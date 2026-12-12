/**
 * Colour and contrast measurements, both from the DOM (declared colours) and
 * from pixels (what was actually rendered — and what the simulated older eye
 * actually receives).
 */
import type { Rect, Rgba } from "../capture/facts.ts";
import { type LinearImage, luminance, srgb8ToLinear } from "../sim/image.ts";

/** WCAG 2.x relative luminance of an 8-bit sRGB colour. */
export function relLuminance(c: { r: number; g: number; b: number }): number {
  return luminance(srgb8ToLinear(Math.round(c.r)), srgb8ToLinear(Math.round(c.g)), srgb8ToLinear(Math.round(c.b)));
}

/** WCAG 2.x contrast ratio (L1 + 0.05) / (L2 + 0.05), 1..21. */
export function contrastRatioL(l1: number, l2: number): number {
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

export function contrastRatio(a: Rgba, b: Rgba): number {
  return contrastRatioL(relLuminance(a), relLuminance(b));
}

/** Composite a translucent foreground over an opaque background. */
export function over(fg: Rgba, bg: Rgba): Rgba {
  const a = fg.a;
  return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
}

export interface PixelContrast {
  /** Luminance of the background (median of the box's border ring). */
  bgL: number;
  /** Luminance of the text strokes (robust extreme away from background). */
  fgL: number;
  /** WCAG-style ratio of the two. */
  ratio: number;
  /** Michelson contrast |fg − bg| / (fg + bg), 0..1 — the contrast
   * definition used for gratings in contrast-sensitivity research. */
  michelson: number;
  /** Fraction of pixels in the box that differ visibly from background. */
  inkCoverage: number;
}

/**
 * Measure the contrast of rendered text inside a page rectangle.
 *
 * Method: the background is the median luminance of a 2-px ring just inside
 * the box (text boxes have padding of background around the glyphs). The
 * foreground is the 4th percentile of luminance (or 96th for light-on-dark),
 * i.e. the darkest/lightest *typical* stroke pixel, which ignores a few stray
 * anti-aliasing or icon pixels. Coordinates are CSS px; `scale` converts to
 * image pixels; `offsetY` handles crops that start below the page top.
 */
export function measureTextContrast(img: LinearImage, rect: Rect, scale: number, offsetY = 0): PixelContrast | undefined {
  const x0 = Math.max(0, Math.floor(rect.x * scale));
  const y0 = Math.max(0, Math.floor((rect.y - offsetY) * scale));
  const x1 = Math.min(img.width, Math.ceil((rect.x + rect.w) * scale));
  const y1 = Math.min(img.height, Math.ceil((rect.y + rect.h - offsetY) * scale));
  if (x1 - x0 < 3 || y1 - y0 < 3) return undefined;
  const ring: number[] = [];
  const all: number[] = [];
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = y * img.width + x;
      const L = luminance(img.r[i]!, img.g[i]!, img.b[i]!);
      all.push(L);
      if (y < y0 + 2 || y >= y1 - 2 || x < x0 + 2 || x >= x1 - 2) ring.push(L);
    }
  }
  ring.sort((a, b) => a - b);
  const bgL = ring[ring.length >> 1]!;
  all.sort((a, b) => a - b);
  const dark = all[Math.floor(all.length * 0.04)]!;
  const light = all[Math.min(all.length - 1, Math.floor(all.length * 0.96))]!;
  // Text is whichever extreme is further from the background in WCAG terms.
  const fgL = contrastRatioL(dark, bgL) >= contrastRatioL(light, bgL) ? dark : light;
  const thr = Math.max(0.02, Math.abs(fgL - bgL) * 0.25);
  let ink = 0;
  for (const L of all) if (Math.abs(L - bgL) > thr) ink++;
  return {
    bgL,
    fgL,
    ratio: contrastRatioL(fgL, bgL),
    michelson: Math.abs(fgL - bgL) / Math.max(1e-6, fgL + bgL),
    inkCoverage: ink / all.length,
  };
}
