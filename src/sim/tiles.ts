/**
 * Simulate a tall (full-page) screenshot one screen at a time.
 *
 * Why: the eye never sees a whole web page at once — straylight, pupil size
 * and adaptation depend on what is on the screen *now*. Tiling by viewport
 * height is both more faithful and bounds memory and time.
 *
 * Neighbouring tiles overlap by 2·M rows and are cross-faded with linear
 * weights that sum to 1, so there are no visible seams.
 */
import { createLinear, cropLinear, type LinearImage } from "./image.ts";
import { simulateVision, type VisionParams, type VisionSummary } from "./pipeline.ts";

export function simulateTiled(img: LinearImage, p: VisionParams, tileH: number): { image: LinearImage; summary: VisionSummary } {
  const { width: W, height: H } = img;
  if (H <= tileH * 1.25) return simulateVision(img, p);
  const M = Math.max(16, Math.min(96, Math.floor(tileH / 4)));
  const out = createLinear(W, H);
  const wsum = new Float32Array(H);
  let summary: VisionSummary | undefined;
  const tiles = Math.ceil(H / tileH);
  for (let i = 0; i < tiles; i++) {
    const a = Math.max(0, i * tileH - M);
    const b = Math.min(H, (i + 1) * tileH + M);
    const res = simulateVision(cropLinear(img, 0, a, W, b - a), p);
    summary ??= res.summary;
    for (let y = a; y < b; y++) {
      // Ramp up across [i·S − M, i·S + M] and down across [(i+1)·S − M, (i+1)·S + M].
      let w = 1;
      if (i > 0) w = Math.min(w, (y - (i * tileH - M)) / (2 * M));
      if (i < tiles - 1) w = Math.min(w, ((i + 1) * tileH + M - y) / (2 * M));
      w = Math.max(0, Math.min(1, w));
      if (w === 0) continue;
      wsum[y]! += w;
      const so = (y - a) * W;
      const doff = y * W;
      for (let x = 0; x < W; x++) {
        out.r[doff + x]! += w * res.image.r[so + x]!;
        out.g[doff + x]! += w * res.image.g[so + x]!;
        out.b[doff + x]! += w * res.image.b[so + x]!;
      }
    }
  }
  for (let y = 0; y < H; y++) {
    const inv = 1 / (wsum[y]! || 1);
    const o = y * W;
    for (let x = 0; x < W; x++) {
      out.r[o + x]! *= inv;
      out.g[o + x]! *= inv;
      out.b[o + x]! *= inv;
    }
  }
  return { image: out, summary: summary! };
}
