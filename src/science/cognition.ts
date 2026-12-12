/**
 * Reading and cognition parameters by age.
 *
 * Every function here is a small, explicit model of a published result.
 * Where we extrapolate beyond the ages a study covered (usually past ~80), the
 * function's doc says so and reports surface it as an assumption.
 */
import { interp } from "../util/stats.ts";

/**
 * MNREAD critical print size (CPS) by age, logMAR. Calabrèse et al. 2016
 * (IOVS 57:3836, open access): trilinear model — constant 0.08 logMAR from 8
 * to 23 years, rising slowly to 0.21 at 68, then faster to 0.34 at 81.
 * Measured binocularly at 40 cm, ~200 cd/m², with habitual near correction.
 * Beyond 81 we continue the last segment's slope (0.01 logMAR/yr), an
 * extrapolation.
 *
 * Below the CPS, reading speed "declines rapidly"; at or above it, people
 * read at their maximum speed. So CPS is the natural "big enough" line for
 * running text.
 */
export function criticalPrintSizeLogMAR(age: number): number {
  if (age <= 23) return 0.08;
  if (age <= 68) return 0.08 + ((0.21 - 0.08) * (age - 23)) / (68 - 23);
  return 0.21 + ((0.34 - 0.21) * (age - 68)) / (81 - 68);
}

/**
 * Print size in logMAR from the x-height's visual angle.
 *
 * Convention (MNREAD / Sloan "M" units): logMAR 0 corresponds to an x-height
 * of 5 arcmin (1M print, x-height 1.454 mm, viewed at 1 m). MNREAD's own
 * labels agree: 1.3 logMAR is "20/400 at 40 cm", i.e. 8M at 0.4 m.
 */
export function logMARFromXHeightArcmin(xHeightArcmin: number): number {
  return Math.log10(xHeightArcmin / 5);
}

export function xHeightArcminFromLogMAR(logMAR: number): number {
  return 5 * 10 ** logMAR;
}

/** Maximum reading speed (wpm), MNREAD norms (Calabrèse 2016): 200 ± 25 wpm
 * from 16 to 40 y, falling gradually to 175 wpm at 81. Linear between 40 and
 * 81; extrapolated beyond 81. */
export function maxReadingWpm(age: number): number {
  if (age <= 40) return 200;
  return 200 - ((200 - 175) * (age - 40)) / (81 - 40);
}

/** Hick–Hyman choice reaction time, ms, for N equally likely options.
 * Sleimen-Malkoun, Temprado & Berton 2013 (Front Aging Neurosci 5:62):
 * young 316.7 + 76.9·log2(N); old (78 ± 7 y) 396.5 + 134.9·log2(N).
 * Between 30 and 78 we interpolate linearly; beyond 78 we hold the old
 * values (no extrapolation of a reaction-time law). */
export function hickMs(n: number, age: number): number {
  const t = Math.min(1, Math.max(0, (age - 30) / (78 - 30)));
  const a = 316.7 + (396.5 - 316.7) * t;
  const b = 76.9 + (134.9 - 76.9) * t;
  return a + b * Math.log2(Math.max(1, n));
}

/** General slowing (Brinley slope) relative to young adults.
 * Lima, Hale & Myerson 1991: ≈1.5 for lexical, ≈2.0 for non-lexical tasks
 * (older group 65–75). Ratcliff et al. 2004: 1.46. We use these for ages
 * 65–75 and interpolate from 1.0 at 30; the 85 value (×1.2 over 75) is an
 * ASSUMPTION to be validated by the study. */
export function slowingFactor(age: number, kind: "lexical" | "nonlexical"): number {
  const at70 = kind === "lexical" ? 1.5 : 2.0;
  return interp(
    [
      [30, 1],
      [70, at70],
      [75, at70],
      [85, at70 * 1.2],
    ],
    age,
  );
}

/** Working-memory capacity used for the agent's memory budget, in chunks.
 * Young ≈ 4 (Cowan 2001). Age bands are an ASSUMPTION informed by
 * Jastrzembski & Charness 2007 (older effective WM 5.4 vs 7 items, i.e.
 * ×0.77) and Hale et al. 2011 (≈ −0.014 SD/yr verbal complex span). */
export function workingMemoryChunks(age: number): number {
  return interp(
    [
      [30, 4],
      [65, 3.5],
      [75, 3],
      [85, 2.5],
    ],
    age,
  );
}

/** Icon interpretation (Leung, McGrenere & Graf 2011): unlabelled icons were
 * correctly interpreted 38 % of the time by older vs 52 % by younger adults;
 * with labels 71 % vs 86 %. */
export const ICON_INTERPRETATION = { olderUnlabelled: 0.38, youngerUnlabelled: 0.52, olderLabelled: 0.71, youngerLabelled: 0.86 } as const;
