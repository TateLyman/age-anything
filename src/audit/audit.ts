/**
 * The audit orchestrator: capture a page once, then for each age profile
 *   1. simulate what that person's eyes receive (full page, one screen at a time),
 *   2. run every rule against the DOM facts + original/simulated pixels,
 *   3. score the findings.
 *
 * Nothing here touches the network except the page load itself, and nothing
 * is written to disk (see report/write.ts for that).
 */
import { basename, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { Browser } from "playwright-core";
import type { Calibration } from "../capture/calibration.ts";
import { type Capture, capturePage, newContext } from "../capture/capture.ts";
import type { PageFacts } from "../capture/facts.ts";
import { CLI_POLICY, checkTarget, type UrlPolicy } from "../capture/urlpolicy.ts";
import { criticalPrintSizeLogMAR, xHeightArcminFromLogMAR } from "../science/cognition.ts";
import type { DeviceProfile } from "../science/devices.ts";
import { cssPxToArcmin, pixelsPerDegree } from "../science/devices.ts";
import { AMBIENT, type Correction } from "../science/vision.ts";
import { type LinearImage, type RgbaImage, toLinear, toRgba } from "../sim/image.ts";
import { ALL_STAGES, type Stage, simulateVision, type VisionParams, type VisionSummary } from "../sim/pipeline.ts";
import { simulateTiled } from "../sim/tiles.ts";
import { withDeadline } from "../util/deadline.ts";
import { interp } from "../util/stats.ts";
import { VERSION } from "../version.ts";
import { measureTextContrast } from "./color.ts";
import type { LegibilityReference, RuleContext } from "./context.ts";
import { DEVICE_LABEL } from "./labels.ts";
import { type AgeProfile, EXTRAPOLATION_AGE, profileFor } from "./profiles.ts";
import type { AuditResultJson } from "./result.ts";
import { ALL_RULES } from "./rules/index.ts";
import { score, testedDomains } from "./score.ts";
import { simulationSummary } from "./simsummary.ts";
import type { Finding } from "./types.ts";

export type AuditResult = AuditResultJson;

export type LightLevel = keyof typeof AMBIENT;

export interface AuditOptions {
  ages: number[];
  device: DeviceProfile;
  correction?: Correction;
  light?: LightLevel;
  /** Max page height to capture and simulate, CSS px. */
  maxPageHeight?: number;
  stages?: Stage[];
  /** Only run these rule ids (default: all). */
  rules?: string[];
  log?: (m: string) => void;
  timeoutMs?: number;
  /** Which URLs may load. Default: the CLI policy (http(s) and local files). */
  policy?: UrlPolicy;
  /** Give up on the whole capture after this long, ms (default 4 minutes). */
  deadlineMs?: number;
}

export interface ProfileRun {
  result: AuditResult;
  /** Simulated full page (same size as capture.fullPage). */
  agedFull: RgbaImage;
  vision: VisionSummary;
}

export interface AuditRun {
  capture: Capture;
  original: LinearImage;
  runs: ProfileRun[];
}

/** Visual angle of the screen diagonal, degrees (the pupil's adapting field). */
/**
 * The URL as it appears in reports people share. Local files are shown
 * relative to the current folder (or by file name alone), so a shared report
 * never reveals the user's home folder or account name.
 */
export function publicUrl(url: string): string {
  if (!url.startsWith("file:")) return url;
  try {
    const path = fileURLToPath(url);
    const rel = relative(process.cwd(), path);
    const inside = rel && !rel.startsWith("..") && !/^[a-zA-Z]:/.test(rel) && !rel.startsWith(sep);
    return inside ? rel.split(sep).join("/") : basename(path);
  } catch {
    return "local file";
  }
}

export function screenDiameterDeg(d: DeviceProfile): number {
  const mm = Math.hypot(d.viewportCss.width, d.viewportCss.height) * d.mmPerCssPx;
  return (2 * Math.atan(mm / (2 * d.viewingDistanceCm * 10)) * 180) / Math.PI;
}

export function visionParams(profile: AgeProfile, device: DeviceProfile, light: LightLevel, stages?: Stage[]): VisionParams {
  return {
    age: profile.age,
    pixelsPerDegree: pixelsPerDegree(device),
    viewingDistanceCm: device.viewingDistanceCm,
    displayWhiteCdM2: device.displayWhiteCdM2,
    screenDiameterDeg: screenDiameterDeg(device),
    correction: profile.correction,
    ambientLux: AMBIENT[light].lux,
    stages: stages ?? ALL_STAGES,
  };
}

/** Run the rules and score for one profile, given already-simulated images. */
export function evaluate(
  facts: PageFacts,
  device: DeviceProfile,
  profile: AgeProfile,
  images: { original?: LinearImage; aged?: LinearImage; coveredHeightCss: number },
  vision?: VisionSummary,
  ruleIds?: string[],
  legibility?: LegibilityReference,
): Finding[] {
  const ctx: RuleContext = {
    facts,
    device,
    age: profile.age,
    original: images.original,
    aged: images.aged,
    scale: device.captureScale,
    coveredHeightCss: images.coveredHeightCss,
    vision,
    legibility,
  };
  const rules = ruleIds ? ALL_RULES.filter((r) => ruleIds.includes(r.meta.id)) : ALL_RULES;
  const findings: Finding[] = [];
  for (const r of rules) {
    try {
      findings.push(...r.run(ctx));
    } catch (e) {
      // A crashing rule must not take the whole audit down; record it.
      findings.push({
        id: `${r.meta.id}-error`,
        ruleId: r.meta.id,
        domain: r.meta.domain,
        severity: "minor",
        title: { en: `Rule ${r.meta.id} failed to run`, ja: `ルール ${r.meta.id} の実行に失敗` },
        description: { en: String(e), ja: String(e) },
        fix: { en: "Please report this bug.", ja: "不具合として報告してください。" },
        measurements: [],
        standards: [],
        citations: [],
        count: 0,
        confidence: 0,
      });
    }
  }
  const SEV = { critical: 0, serious: 1, moderate: 2, minor: 3 } as const;
  return findings.filter((f) => f.count > 0).sort((a, b) => SEV[a.severity] - SEV[b.severity] || b.confidence * b.count - a.confidence * a.count);
}

export async function auditUrl(browser: Browser, url: string, o: AuditOptions): Promise<AuditRun> {
  const log = o.log ?? (() => {});
  const light = o.light ?? "office";
  const policy = o.policy ?? CLI_POLICY;
  const check = checkTarget(url, policy);
  if (!check.ok) throw new Error(check.reason);
  const ctx = await newContext(browser, o.device, { policy });
  const page = await ctx.newPage();
  let capture: Capture;
  try {
    capture = await withDeadline(
      capturePage(page, check.url.href, { device: o.device, maxPageHeight: o.maxPageHeight ?? 5000, timeoutMs: o.timeoutMs, log, policy }),
      o.deadlineMs ?? 240_000,
      "Capturing the page",
    );
  } finally {
    await ctx.close().catch(() => undefined);
  }
  return auditCapture(capture, o, light, log);
}

export function auditCapture(capture: Capture, o: AuditOptions, light: LightLevel, log: (m: string) => void): AuditRun {
  const original = toLinear(capture.fullPage);
  const runs: ProfileRun[] = [];
  for (const age of o.ages) {
    const profile = profileFor(age, o.correction ?? "readers");
    const t0 = performance.now();
    const params = visionParams(profile, o.device, light, o.stages);
    log(`Simulating age ${age} (${capture.fullPage.width}×${capture.fullPage.height} px)`);
    const tileH = o.device.viewportCss.height * o.device.captureScale;
    const { image: aged, summary } = simulateTiled(original, params, tileH);
    const simMs = performance.now() - t0;
    const t1 = performance.now();
    const legibility = capture.calibration ? legibilityReference(capture.calibration, params, o.device, profile.age) : undefined;
    const findings = evaluate(capture.facts, o.device, profile, { original, aged, coveredHeightCss: capture.fullPageCssHeight }, summary, o.rules, legibility);
    const rulesMs = performance.now() - t1;
    const warnings: string[] = [];
    if (age >= EXTRAPOLATION_AGE) warnings.push(`Age ${age} is beyond the range of some source data (most end at 80–81); those models are extrapolated.`);
    if (capture.facts.truncated || capture.facts.pageHeight > capture.fullPageCssHeight)
      warnings.push(`Only the first ${Math.round(capture.fullPageCssHeight)} CSS px of a ${Math.round(capture.facts.pageHeight)} px page were analysed visually.`);
    const result: AuditResult = {
      schemaVersion: 1,
      tool: { name: "age-anything", version: VERSION },
      url: publicUrl(capture.facts.finalUrl || capture.facts.url),
      title: capture.facts.title,
      lang: capture.facts.lang,
      generatedAt: new Date().toISOString(),
      profile: { id: profile.id, age: profile.age, label: profile.label, conditions: profile.conditions },
      device: { id: o.device.id, label: DEVICE_LABEL[o.device.id] ?? o.device.label, viewingDistanceCm: o.device.viewingDistanceCm, input: o.device.input },
      score: score(findings, { tested: testedDomains(capture.facts) }),
      findings,
      simulation: simulationSummary(profile, o.device, summary, light),
      images: { crops: {} },
      stats: {
        texts: capture.facts.texts.length,
        targets: capture.facts.targets.length,
        media: capture.facts.media.length,
        pageHeightCss: capture.facts.pageHeight,
        truncated: capture.facts.truncated,
      },
      timingsMs: { ...capture.timings, simulate: simMs, rules: rulesMs },
      warnings,
    };
    runs.push({ result, agedFull: toRgba(aged), vision: summary });
  }
  return { capture, original, runs };
}

/** Simulate the calibration text and read off the yardstick. */
export function legibilityReference(cal: Calibration, params: VisionParams, device: DeviceProfile, age: number): LegibilityReference {
  const { image } = simulateVision(cal.image, params);
  const orig = toLinear(cal.image);
  const curve: LegibilityReference["curve"] = [];
  for (const l of cal.lines) {
    const a = measureTextContrast(image, l.rect, device.captureScale);
    const o = measureTextContrast(orig, l.rect, device.captureScale);
    if (a && o && o.michelson > 0) curve.push({ xHeightArcmin: cssPxToArcmin(l.xHeightPx, device), orig: o.michelson, aged: a.michelson });
  }
  curve.sort((a, b) => a.xHeightArcmin - b.xHeightArcmin);
  const cpsArcmin = xHeightArcminFromLogMAR(criticalPrintSizeLogMAR(age));
  const atCps = interp(
    curve.map((c) => [c.xHeightArcmin, c.aged / c.orig] as const),
    cpsArcmin,
  );
  return { curve, atCps, cpsArcmin };
}
