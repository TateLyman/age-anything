/**
 * Shared context and helpers for rules.
 */
import type { PageFacts, Rect } from "../capture/facts.ts";
import type { DeviceProfile } from "../science/devices.ts";
import type { LinearImage } from "../sim/image.ts";
import type { VisionSummary } from "../sim/pipeline.ts";
import type { Finding, L10n, Measurement, RuleMeta, Severity, StandardRef } from "./types.ts";

export interface RuleContext {
  facts: PageFacts;
  device: DeviceProfile;
  age: number;
  /** Full-page images in linear light; `scale` image px per CSS px; the
   * images cover page y ∈ [0, coveredHeightCss). */
  original?: LinearImage;
  aged?: LinearImage;
  scale: number;
  coveredHeightCss: number;
  vision?: VisionSummary;
  /** Legibility yardstick from the calibration text (see capture/calibration.ts). */
  legibility?: LegibilityReference;
}

export interface LegibilityReference {
  /** Pixel-measured Michelson contrast of the black reference text, as
   * rendered (orig) and after simulation (aged), by x-height. */
  curve: { xHeightArcmin: number; orig: number; aged: number }[];
  /** Fraction of contrast black text keeps at this person's critical print
   * size (aged / orig): the yardstick. */
  atCps: number;
  cpsArcmin: number;
}

export interface Rule {
  meta: RuleMeta;
  run(ctx: RuleContext): Finding[];
}

export interface Instance {
  selector: string;
  rect: Rect;
  excerpt?: string;
  /** "Badness" used to pick the worst example; higher = worse. */
  badness: number;
  severity: Severity;
  measurements: Measurement[];
  value?: number;
  confidence?: number;
}

const SEV_ORDER: Severity[] = ["critical", "serious", "moderate", "minor"];

/**
 * Group per-element instances into one finding per severity level, using the
 * worst instance as the example. One finding that says "23 links are too
 * small" is more useful than 23 findings that say the same thing.
 */
export function grouped(
  meta: RuleMeta,
  instances: Instance[],
  text: (worst: Instance, count: number, sev: Severity) => { title: L10n; description: L10n; fix: L10n },
  extra?: { standards?: (sev: Severity) => StandardRef[] },
): Finding[] {
  const out: Finding[] = [];
  for (const sev of SEV_ORDER) {
    const group = instances.filter((i) => i.severity === sev).sort((a, b) => b.badness - a.badness);
    if (group.length === 0) continue;
    const worst = group[0]!;
    const t = text(worst, group.length, sev);
    out.push({
      id: `${meta.id}-${sev}`,
      ruleId: meta.id,
      domain: meta.domain,
      severity: sev,
      title: t.title,
      description: t.description,
      fix: t.fix,
      selector: worst.selector,
      rect: worst.rect,
      excerpt: worst.excerpt,
      measurements: worst.measurements,
      standards: extra?.standards ? extra.standards(sev) : meta.standards,
      citations: meta.citations,
      count: group.length,
      confidence: worst.confidence ?? 0.8,
      instances: group.slice(0, 25).map((i) => ({ selector: i.selector, rect: i.rect, excerpt: i.excerpt, value: i.value })),
    });
  }
  return out;
}

export function single(meta: RuleMeta, f: Omit<Finding, "id" | "ruleId" | "domain" | "citations" | "standards"> & { standards?: StandardRef[]; idSuffix?: string }): Finding {
  const { idSuffix, ...rest } = f;
  return { id: `${meta.id}${idSuffix ? `-${idSuffix}` : ""}`, ruleId: meta.id, domain: meta.domain, citations: meta.citations, standards: f.standards ?? meta.standards, ...rest };
}

export const pct = (v: number) => `${Math.round(v * 100)}%`;
export const r1 = (v: number) => Math.round(v * 10) / 10;
export const short = (raw: string, n = 70) => {
  const s = raw
    .replace(/[\u200b-\u200f\u2060\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
};
