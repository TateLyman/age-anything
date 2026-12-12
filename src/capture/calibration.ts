/**
 * Legibility yardstick. We render black-on-white reference text, in the
 * page's own body font, at a range of sizes, on the same emulated device. The
 * audit simulates this image exactly like the page. Black text at the
 * person's critical print size is, by definition, text they read at full
 * speed (Calabrèse et al. 2016), so the contrast it still has *after*
 * simulation is a reference level: page text that arrives at the eye with
 * less contrast than that is flagged.
 *
 * Doing this per page and per font removes most of the measurement's
 * dependence on font, anti-aliasing and the contrast metric itself.
 */
import type { Browser, Page } from "playwright-core";
import { STEP_MS, withDeadline } from "../util/deadline.ts";
import type { RgbaImage } from "../sim/image.ts";
import { decodePng } from "../util/png.ts";
import type { Rect } from "./facts.ts";
import { guardContext, type UrlPolicy } from "./urlpolicy.ts";

export interface CalibrationLine {
  fontSizePx: number;
  xHeightPx: number;
  rect: Rect;
}

export interface Calibration {
  image: RgbaImage;
  lines: CalibrationLine[];
  fontFamily: string;
}

export const CALIBRATION_SIZES = [8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 28, 32, 40];
const SAMPLE = "Readable text 読みやすさ";

const FONT_FACE = /@font-face\s*\{[^{}]*\}/g;

/** Make url(...) references inside @font-face blocks absolute, against the stylesheet's URL. */
export function absolutiseFontFaces(css: string, base: string): string[] {
  const out: string[] = [];
  for (const m of css.match(FONT_FACE) ?? []) {
    out.push(
      m.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)'"\s]*))\s*\)/g, (all, d?: string, q?: string, b?: string) => {
        try {
          const abs = new URL((d ?? q ?? b ?? "").trim(), base);
          return /^(https?|data|file):$/.test(abs.protocol) ? `url("${abs.href.replace(/["\\]/g, "")}")` : "none";
        } catch {
          return all;
        }
      }),
    );
  }
  return out;
}

/**
 * The page's @font-face rules, so the yardstick text uses the same font.
 * Only @font-face blocks are taken (they cannot contain other CSS), so the
 * page cannot restyle the yardstick. Cross-origin stylesheets are fetched
 * from Node; each fetch is bounded.
 */
export async function collectFontFaces(page: Page): Promise<string[]> {
  const { rules, crossOrigin } = await withDeadline(
    page.evaluate(() => {
      const rules: string[] = [];
      const crossOrigin: string[] = [];
      for (const sheet of Array.from(document.styleSheets)) {
        let list: CSSRuleList;
        try {
          list = sheet.cssRules;
        } catch {
          if (sheet.href) crossOrigin.push(sheet.href);
          continue;
        }
        for (const r of Array.from(list)) if (r instanceof CSSFontFaceRule) rules.push(`${sheet.href ?? location.href}\n${r.cssText}`);
      }
      return { rules: rules.slice(0, 80), crossOrigin: crossOrigin.slice(0, 10) };
    }),
    STEP_MS,
    "Reading the page's fonts",
  );
  const out: string[] = [];
  for (const r of rules) {
    const i = r.indexOf("\n");
    out.push(...absolutiseFontFaces(r.slice(i + 1), r.slice(0, i)));
  }
  for (const href of crossOrigin) {
    if (!/^https?:/.test(href)) continue;
    try {
      const res = await page.context().request.get(href, { timeout: 5000, maxRedirects: 3 });
      if (!res.ok()) continue;
      const body = await res.body();
      if (body.length > 512 * 1024) continue;
      out.push(...absolutiseFontFaces(body.toString("utf8"), href));
    } catch {
      /* the font falls back; the yardstick is then slightly less exact */
    }
  }
  return out.slice(0, 120);
}

export interface CalibrationDevice {
  viewport: { width: number; height: number };
  deviceScaleFactor: number;
  isMobile: boolean;
  hasTouch: boolean;
}

/**
 * Render the yardstick in its own throwaway context with JavaScript disabled,
 * so the page under test cannot touch it (research/reviews/security.md #3).
 */
export async function captureCalibration(browser: Browser, device: CalibrationDevice, fontFamily: string, fontFaces: string[], policy: UrlPolicy): Promise<Calibration> {
  const ctx = await browser.newContext({ ...device, javaScriptEnabled: false, serviceWorkers: "block" });
  try {
    await guardContext(ctx, policy);
    const page = await ctx.newPage();
    const family = fontFamily.replace(/[<>{};]/g, "");
    const html = `<!doctype html><meta charset="utf-8"><style>
${fontFaces.join("\n").replace(/<\/style/gi, "")}
html,body{margin:0;background:#fff;color:#000}
div{padding:10px 12px;line-height:1.5;white-space:nowrap;font-family:${family}}
</style>${CALIBRATION_SIZES.map((s) => `<div style="font-size:${s}px"><span>${SAMPLE}</span></div>`).join("")}`;
    await withDeadline(page.setContent(html, { waitUntil: "load", timeout: STEP_MS }), STEP_MS, "Rendering the legibility yardstick");
    await withDeadline(
      page.evaluate(() => document.fonts.ready.then(() => undefined)),
      10_000,
      "Loading fonts",
    ).catch(() => undefined);
    const lines = await withDeadline(
      page.evaluate((sizes) => {
        const c = document.createElement("canvas").getContext("2d")!;
        return [...document.querySelectorAll("div > span")].map((el, i) => {
          const r = (el as HTMLElement).getBoundingClientRect();
          const cs = getComputedStyle(el);
          c.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          const xh = c.measureText("x").actualBoundingBoxAscent;
          return { fontSizePx: sizes[i]!, xHeightPx: xh, rect: { x: r.x - 2, y: r.y - 2, w: r.width + 4, h: r.height + 4 } };
        });
      }, CALIBRATION_SIZES),
      STEP_MS,
      "Measuring the yardstick",
    );
    // The clip is computed from known sizes, never from page-controlled values.
    const height = Math.min(2400, Math.ceil(Math.max(...lines.map((l) => l.rect.y + l.rect.h)) + 12));
    const width = device.viewport.width;
    const image = decodePng(await page.screenshot({ type: "png", fullPage: true, clip: { x: 0, y: 0, width, height }, timeout: STEP_MS }));
    return { image, lines, fontFamily };
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

/** The body font a page mostly uses (by amount of text). */
export function dominantFont(texts: { text: string; fontFamily: string; role: string }[]): string {
  const tally = new Map<string, number>();
  for (const t of texts) if (t.role === "body" || t.role === "link") tally.set(t.fontFamily, (tally.get(t.fontFamily) ?? 0) + t.text.length);
  let best = "system-ui, sans-serif";
  let n = 0;
  for (const [f, c] of tally) if (c > n) [best, n] = [f, c];
  return best;
}
