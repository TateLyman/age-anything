/**
 * Write an audit run to a report folder:
 *
 *   index.html                 bilingual report (open it in any browser)
 *   report.json                machine-readable results (schema: audit/result.ts)
 *   report.sarif               for GitHub code scanning / IDE viewers
 *   badge.svg, badge.json      "Age-Ready" badge (static SVG + shields endpoint)
 *   img/you.png                first screen as rendered
 *   img/age-80.png             first screen as simulated (one per age)
 *   img/full-age-80.png        whole page as simulated
 *   img/compare-age-80.png     side by side (shareable)
 *   img/compare-age-80.gif|mp4 crossfade animation (main age only)
 *   img/crops/…                one before/after crop per finding
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Browser } from "playwright-core";
import type { AuditRun } from "../audit/audit.ts";
import type { AuditResultJson } from "../audit/result.ts";
import { RULE_METAS } from "../audit/rules/index.ts";
import { cropRgba, type RgbaImage } from "../sim/image.ts";
import { encodePng } from "../util/png.ts";
import { badgeSvg, shieldsEndpoint, worstSeverity } from "./badge.ts";
import { renderHtml } from "./html.ts";
import { composeMedia } from "./media.ts";
import { toSarif } from "./sarif.ts";

export interface WriteOptions {
  outDir: string;
  lang: "en" | "ja";
  /** Produce GIF/MP4 (needs the browser). */
  media?: boolean;
  browser?: Browser;
  log?: (m: string) => void;
}

export interface WrittenReport {
  outDir: string;
  html: string;
  json: string;
  sarif: string;
  results: AuditResultJson[];
  mediaError?: string;
}

const png = (img: RgbaImage) => Buffer.from(encodePng(img));

export async function writeReport(run: AuditRun, o: WriteOptions): Promise<WrittenReport> {
  const log = o.log ?? (() => {});
  const img = join(o.outDir, "img");
  await mkdir(join(img, "crops"), { recursive: true });
  const cap = run.capture;
  const s = cap.facts.devicePixelRatio || 1;
  const vw = cap.fullPage.width;
  const vh = Math.min(cap.fullPage.height, Math.round(cap.facts.viewport.height * s));

  const youTop = cropRgba(cap.fullPage, 0, 0, vw, vh);
  await writeFile(join(img, "you.png"), png(youTop));
  let mediaError: string | undefined;

  for (const [i, pr] of run.runs.entries()) {
    const r = pr.result;
    const tag = `age-${r.profile.age}`;
    const agedTop = cropRgba(pr.agedFull, 0, 0, vw, vh);
    await writeFile(join(img, `${tag}.png`), png(agedTop));
    await writeFile(join(img, `full-${tag}.png`), png(pr.agedFull));
    r.images.viewportYou = "img/you.png";
    r.images.viewportAged = `img/${tag}.png`;
    r.images.fullAged = `img/full-${tag}.png`;

    // Crops: the finding's element plus context, capped in size.
    for (const f of r.findings) {
      if (!f.rect || f.rect.w <= 0 || f.rect.h <= 0) continue;
      if ((f.rect.y + f.rect.h) * s > cap.fullPage.height) continue;
      const pad = 24;
      const cw = Math.min(vw, Math.max(f.rect.w * s + 2 * pad * s, 240 * s), 640 * s);
      const ch = Math.min(Math.max(f.rect.h * s + 2 * pad * s, 120 * s), 360 * s);
      const cx = Math.max(0, Math.min(vw - cw, (f.rect.x + f.rect.w / 2) * s - cw / 2));
      const cy = Math.max(0, Math.min(cap.fullPage.height - ch, (f.rect.y + f.rect.h / 2) * s - ch / 2));
      const base = `crops/${tag}-${f.id}`;
      await writeFile(join(img, `${base}-you.png`), png(cropRgba(cap.fullPage, cx, cy, cw, ch)));
      await writeFile(join(img, `${base}-aged.png`), png(cropRgba(pr.agedFull, cx, cy, cw, ch)));
      r.images.crops[f.id] = { you: `img/${base}-you.png`, aged: `img/${base}-aged.png` };
    }

    if (o.browser) {
      // Shareable media. Animation only for the first (main) age to save time.
      const wantAnim = o.media !== false && i === 0;
      const pairs = [{ you: youTop, aged: agedTop }];
      if (wantAnim) {
        // Add two more screens further down the page, if it is long enough.
        for (const frac of [0.33, 0.66]) {
          const y = Math.round(((cap.fullPage.height - vh) * frac) / s) * s;
          if (y < vh * 0.8) continue;
          pairs.push({ you: cropRgba(cap.fullPage, 0, y, vw, vh), aged: cropRgba(pr.agedFull, 0, y, vw, vh) });
        }
      }
      try {
        log(`Composing media for age ${r.profile.age}`);
        const m = await composeMedia(
          o.browser,
          pairs,
          {
            you: o.lang === "ja" ? "あなた" : "You",
            aged: o.lang === "ja" ? `${r.profile.age}歳（シミュレーション）` : `Age ${r.profile.age} (simulated)`,
            caption: `${r.url} — age-anything`,
          },
          { gif: wantAnim, mp4: wantAnim, panelWidth: Math.min(720, cap.facts.viewport.width) },
        );
        await writeFile(join(img, `compare-${tag}.png`), m.sideBySidePng);
        r.images.sideBySide = `img/compare-${tag}.png`;
        if (m.gif) {
          await writeFile(join(img, `compare-${tag}.gif`), m.gif);
          r.images.gif = `img/compare-${tag}.gif`;
        }
        if (m.mp4) {
          await writeFile(join(img, `compare-${tag}.mp4`), m.mp4);
          r.images.mp4 = `img/compare-${tag}.mp4`;
        } else if (m.mp4Error) {
          mediaError = m.mp4Error;
          r.warnings.push(`MP4 video not produced: ${m.mp4Error}`);
        }
      } catch (e) {
        mediaError = String(e);
        r.warnings.push(`Media composition failed: ${String(e)}`);
      }
    }
  }

  const results = run.runs.map((r) => r.result);
  const main = results[0]!;
  const html = join(o.outDir, "index.html");
  const json = join(o.outDir, "report.json");
  const sarif = join(o.outDir, "report.sarif");
  await writeFile(html, renderHtml(results, { lang: o.lang }));
  await writeFile(json, `${JSON.stringify(results.length === 1 ? main : results, null, 2)}\n`);
  await writeFile(sarif, `${JSON.stringify(toSarif(results, RULE_METAS), null, 2)}\n`);
  await writeFile(join(o.outDir, "summary.md"), summaryMarkdown(results));
  const worst = worstSeverity(main.findings);
  await writeFile(join(o.outDir, "badge.svg"), badgeSvg(main.score.overall, String(main.profile.age), worst));
  await writeFile(join(o.outDir, "badge.json"), `${JSON.stringify(shieldsEndpoint(main.score.overall, String(main.profile.age), worst))}\n`);
  return { outDir: o.outDir, html, json, sarif, results, mediaError };
}

/** Short Markdown summary (for PR comments and CI logs). */
export function summaryMarkdown(results: AuditResultJson[]): string {
  const lines: string[] = [];
  for (const r of results) {
    const sev = { critical: "▲ critical", serious: "◆ serious", moderate: "● moderate", minor: "○ minor" } as const;
    lines.push(
      `### age-anything · ${r.profile.label.en} · ${r.device.label.en}: **${Math.round(r.score.overall)}/100**`,
      "",
      `Seeing ${Math.round(r.score.byDomain.vision)} · Pointing ${Math.round(r.score.byDomain.motor)} · Understanding ${Math.round(r.score.byDomain.cognition)} · Hearing ${Math.round(r.score.byDomain.hearing)}`,
      "",
    );
    if (r.findings.length === 0) lines.push("No problems found for this profile.", "");
    else {
      lines.push("| | Finding | Fix |", "|---|---|---|");
      for (const f of r.findings.slice(0, 10))
        lines.push(
          `| ${sev[f.severity]} | ${f.title.en.replace(/\|/g, "\\|")}${f.excerpt ? ` — “${f.excerpt.slice(0, 40).replace(/\|/g, "\\|")}”` : ""} | ${f.fix.en.replace(/\|/g, "\\|")} |`,
        );
      if (r.findings.length > 10) lines.push("", `…and ${r.findings.length - 10} more in the full report.`);
      lines.push("");
    }
  }
  lines.push(
    "<sub>Simulated with [age-anything](https://github.com/TateLyman/age-anything): a design and research tool, not a medical device. Real people vary; test with older adults too.</sub>",
  );
  return `${lines.join("\n")}\n`;
}
