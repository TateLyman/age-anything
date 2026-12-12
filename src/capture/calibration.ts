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
import type { Page } from "playwright-core";
import type { RgbaImage } from "../sim/image.ts";
import { decodePng } from "../util/png.ts";
import type { Rect } from "./facts.ts";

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
const SAMPLE = "Reading needs enough contrast and size 読みやすさ";

export async function captureCalibration(page: Page, fontFamily: string): Promise<Calibration> {
  const html = `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;background:#fff;color:#000}
div{padding:10px 12px;line-height:1.5;white-space:nowrap;font-family:${fontFamily.replace(/[<>]/g, "")}}
</style>${CALIBRATION_SIZES.map((s) => `<div style="font-size:${s}px"><span>${SAMPLE}</span></div>`).join("")}`;
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const lines = await page.evaluate((sizes) => {
    const c = document.createElement("canvas").getContext("2d")!;
    return [...document.querySelectorAll("div > span")].map((el, i) => {
      const r = (el as HTMLElement).getBoundingClientRect();
      const cs = getComputedStyle(el);
      c.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const xh = c.measureText("x").actualBoundingBoxAscent;
      return { fontSizePx: sizes[i]!, xHeightPx: xh, rect: { x: r.x - 2, y: r.y - 2, w: r.width + 4, h: r.height + 4 } };
    });
  }, CALIBRATION_SIZES);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const width = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, window.innerWidth));
  const image = decodePng(await page.screenshot({ type: "png", fullPage: true, clip: { x: 0, y: 0, width, height } }));
  return { image, lines, fontFamily };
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
