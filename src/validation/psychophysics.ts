/**
 * "Psychophysics on the simulator".
 *
 * How do you check that an image simulation reproduces a published
 * contrast-sensitivity curve? Do to the simulator exactly what a vision
 * scientist does to a participant: show it sinusoidal gratings of a given
 * spatial frequency, lower the contrast until the grating is just visible,
 * and call 1/(that contrast) the sensitivity.
 *
 * "Just visible" here means: after simulation, the grating's contrast is at
 * least the YOUNG viewer's own threshold — i.e. the young viewer looking at
 * the simulated image could just see it. If the simulator is right, the
 * sensitivity it recovers equals the older observer's published sensitivity.
 */
import { type VisionParams, simulateVision } from "../sim/pipeline.ts";
import { createLinear } from "../sim/image.ts";
import { csfYoung } from "../science/vision.ts";

export interface CsfPoint {
  cpd: number;
  sensitivity: number;
}

function gratingImage(cpd: number, contrast: number, ppd: number, widthDeg = 16, heightPx = 48) {
  const W = Math.round(widthDeg * ppd);
  const img = createLinear(W, heightPx);
  // Mean luminance 0.5 of display white (Michelson contrast around it).
  for (let x = 0; x < W; x++) {
    const v = 0.5 * (1 + contrast * Math.sin((2 * Math.PI * cpd * x) / ppd));
    for (let y = 0; y < heightPx; y++) {
      const i = y * W + x;
      img.r[i] = v;
      img.g[i] = v;
      img.b[i] = v;
    }
  }
  return img;
}

/** Michelson contrast of the luminance along the central row, ignoring the
 * outer 25 % on each side (edge effects). */
function measuredContrast(Y: (i: number) => number, W: number, H: number): number {
  const y = H >> 1;
  let lo = Infinity;
  let hi = -Infinity;
  for (let x = Math.floor(W * 0.25); x < Math.floor(W * 0.75); x++) {
    const v = Y(y * W + x);
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return (hi - lo) / Math.max(1e-9, hi + lo);
}

export function recoveredSensitivity(cpd: number, base: Omit<VisionParams, "pixelsPerDegree">, ppd = 64): number {
  const target = 1 / csfYoung(cpd); // young viewer's threshold
  const vis = (c: number) => {
    const { image } = simulateVision(gratingImage(cpd, c, ppd), { ...base, pixelsPerDegree: ppd });
    return measuredContrast((i) => 0.2126 * image.r[i]! + 0.7152 * image.g[i]! + 0.0722 * image.b[i]!, image.width, image.height);
  };
  // Bisection on log contrast.
  let lo = Math.log(1e-4);
  let hi = Math.log(1);
  if (vis(1) < target) return 1; // invisible even at 100 % contrast
  for (let it = 0; it < 16; it++) {
    const mid = (lo + hi) / 2;
    if (vis(Math.exp(mid)) >= target) hi = mid;
    else lo = mid;
  }
  return 1 / Math.exp(hi);
}

export function recoveredCsf(freqs: number[], base: Omit<VisionParams, "pixelsPerDegree">, ppd = 64): CsfPoint[] {
  return freqs.map((cpd) => ({ cpd, sensitivity: recoveredSensitivity(cpd, base, ppd) }));
}

/** Root-mean-square difference in log10 units between two curves. */
export function rmseLog(a: CsfPoint[], b: [number, number][]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (Math.log10(a[i]!.sensitivity) - Math.log10(b[i]![1])) ** 2;
  return Math.sqrt(s / a.length);
}

