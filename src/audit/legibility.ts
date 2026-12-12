/**
 * How readable one piece of text is for the simulated person. Shared by the
 * vision rules (which report problems) and agent mode (which hides or garbles
 * text the person could not read).
 *
 * Two numbers:
 *   sizeDeficit  critical print size − this text's print size, in logMAR.
 *                > 0 means smaller than the person reads at full speed.
 *   margin       contrast at the eye ÷ contrast at the eye of black text at
 *                the critical print size (the "yardstick", see
 *                capture/calibration.ts). < 1 means fainter than that.
 */
import type { TextBlock } from "../capture/facts.ts";
import { criticalPrintSizeLogMAR, logMARFromXHeightArcmin } from "../science/cognition.ts";
import { cssPxToArcmin } from "../science/devices.ts";
import { lensRgbMatrix, REFERENCE_AGE } from "../science/vision.ts";
import { luminance, srgbToLinear } from "../sim/image.ts";
import { interp } from "../util/stats.ts";
import { measureTextContrast, over } from "./color.ts";
import type { RuleContext } from "./context.ts";

const BLACK = { r: 0, g: 0, b: 0 };
const WHITE = { r: 255, g: 255, b: 255 };

/** Michelson luminance contrast of two sRGB colours after screen reflections
 * (uniform veil, relative to white) and the ageing lens (white re-adapted). */
export function michelsonAtEye(fg: { r: number; g: number; b: number }, bg: { r: number; g: number; b: number }, age: number, veil: number): number {
  const m = lensRgbMatrix(Math.max(REFERENCE_AGE, age)).matrix;
  const lum = (c: { r: number; g: number; b: number }) => {
    const v = [srgbToLinear(c.r / 255), srgbToLinear(c.g / 255), srgbToLinear(c.b / 255)].map((x) => (x + veil) / (1 + veil));
    const r = m[0] * v[0]! + m[1] * v[1]! + m[2] * v[2]!;
    const g = m[3] * v[0]! + m[4] * v[1]! + m[5] * v[2]!;
    const b = m[6] * v[0]! + m[7] * v[1]! + m[8] * v[2]!;
    return luminance(r, g, b);
  };
  const f = lum(fg);
  const k = lum(bg);
  return Math.abs(f - k) / Math.max(1e-6, f + k);
}

export interface TextAssessment {
  xHeightArcmin: number;
  logMAR: number;
  cpsLogMAR: number;
  sizeDeficit: number;
  /** Undefined when there is no yardstick or no measurable ink. */
  margin?: number;
  colourContrast?: number;
  /** Share of the colour contrast that reaches the eye. */
  kept?: number;
  /** Was the contrast read from pixels (image background) rather than colours? */
  fromPixels?: boolean;
}

export function assessText(t: TextBlock, ctx: RuleContext): TextAssessment {
  const xArc = cssPxToArcmin(t.xHeightPx, ctx.device);
  const logMAR = logMARFromXHeightArcmin(Math.max(0.1, xArc));
  const cps = criticalPrintSizeLogMAR(ctx.age);
  const out: TextAssessment = { xHeightArcmin: xArc, logMAR, cpsLogMAR: cps, sizeDeficit: cps - logMAR };
  const ref = ctx.legibility;
  if (!ref || !(ref.atCps > 0) || ref.curve.length < 2) return out;
  const pts = ref.curve;
  const curve = (pick: (c: (typeof pts)[number]) => number) =>
    interp(
      pts.map((c) => [c.xHeightArcmin, pick(c)] as const),
      xArc,
    );
  // Contrast at the eye = (colour contrast after screen reflections and the
  // ageing lens) × (share of contrast that text of this size keeps through
  // blur, straylight and contrast-sensitivity loss, read off the black
  // reference text of the same size). Using the reference for the spatial
  // part avoids pixel-measurement noise on individual elements.
  const keptHere = curve((c) => c.aged / c.orig);
  const veil = ctx.vision?.ambientVeilRel ?? 0;
  let eye: number;
  let colourContrast: number;
  if (!t.backgroundUncertain) {
    const fg = over(t.color, t.domBackground);
    colourContrast = michelsonAtEye(fg, t.domBackground, 0, 0);
    eye = michelsonAtEye(fg, t.domBackground, ctx.age, veil) * keptHere;
  } else {
    // Image/gradient background: fall back to pixels (less precise).
    if (!ctx.original || !ctx.aged || t.rect.y + t.rect.h > ctx.coveredHeightCss) return out;
    const a = measureTextContrast(ctx.aged, t.rect, ctx.scale);
    const o = measureTextContrast(ctx.original, t.rect, ctx.scale);
    if (!a || !o || o.inkCoverage < 0.01 || o.michelson < 0.02) return out;
    colourContrast = Math.min(1, o.michelson / curve((c) => c.orig));
    eye = colourContrast * Math.min(1.2, a.michelson / o.michelson);
    out.fromPixels = true;
  }
  const yardstick = michelsonAtEye(BLACK, WHITE, ctx.age, veil) * ref.atCps;
  out.margin = eye / yardstick;
  out.colourContrast = colourContrast;
  out.kept = eye / Math.max(1e-6, colourContrast);
  return out;
}
