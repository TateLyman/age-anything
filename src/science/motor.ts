/**
 * Motor model: where does a finger (or mouse pointer) actually land, and how
 * long does it take to get there?
 *
 * TOUCH. When an older adult aims at the centre of a button, the contact point
 * lands somewhere around it. We model the landing point as a 2-D Gaussian with
 * standard deviation σ (mm) in each axis, plus a small "lapse" probability ε
 * of a miss for other reasons (a slip, pressing too long so it counts as a
 * long-press, a stray second finger). Then, for a rectangular target
 * W × H mm aimed at its centre:
 *
 *     P(hit) = (1 − ε) · P(|X| < W/2) · P(|Y| < H/2),   X, Y ~ N(0, σ²)
 *
 * The two parameters were FITTED to the error rates Kobayashi et al. (2011)
 * measured with 20 Japanese adults in their 60s–70s on a phone-sized screen:
 *
 *     target   4.7 mm   7.8 mm   10.9 mm
 *     observed 39 %     6.5 %    5.6 %
 *     model    37.8 %   9.4 %    3.7 %      (σ = 1.83 mm, ε = 3.1 %)
 *
 * (test/validation/motor.test.ts re-runs this fit.) A version with the
 * measured right-hand bias (+2.0 mm right) fits slightly better but is
 * handedness-specific; design guidance should hold for left-handers too, so
 * the bias-free model is the default. See SCIENCE.md §Motor.
 *
 * AGE. Kobayashi's sample is ~70 years old. Young adults have σ ≈ 1.5 mm
 * (Bi, Li & Zhai 2013, ages 18–45). We interpolate linearly in age between
 * those anchors (30 y → 1.5 mm, 70 y → 1.83 mm) and EXTRAPOLATE beyond 79,
 * which is an assumption flagged in every report. No published touch data
 * exist for people over 80 (see research/motor-cognition-hearing.md, gaps).
 *
 * MOUSE. Findlater et al. (2013): with 48-px targets older adults (61–86)
 * made 4.18 % errors with a mouse vs 2.89 % for younger adults — similar
 * accuracy, but they were 2.05× slower (1.62 s vs 0.79 s). With a mouse, age
 * shows up mainly as time, double-click failures and drag failures, not as
 * missed clicks on reasonably sized targets.
 */
import { intervalProb, normCdf, normInv } from "../util/stats.ts";

export const TOUCH_ANCHORS = {
  youngAge: 30,
  youngSigmaMm: 1.5, // Bi, Li & Zhai 2013 (σa, ages 18–45)
  youngLapse: 0.0026, // Findlater 2013: younger touch error 0.26 %
  oldAge: 70,
  oldSigmaMm: 1.83, // fitted to Kobayashi 2011
  oldLapse: 0.031, // fitted to Kobayashi 2011
} as const;

/** Endpoint scatter σ (mm per axis) for touch at a given age. */
export function touchSigmaMm(age: number): number {
  const a = TOUCH_ANCHORS;
  const t = (Math.max(a.youngAge, age) - a.youngAge) / (a.oldAge - a.youngAge);
  return a.youngSigmaMm + (a.oldSigmaMm - a.youngSigmaMm) * t;
}

export function touchLapse(age: number): number {
  const a = TOUCH_ANCHORS;
  const t = (Math.max(a.youngAge, age) - a.youngAge) / (a.oldAge - a.youngAge);
  return Math.min(0.2, a.youngLapse + (a.oldLapse - a.youngLapse) * t);
}

/**
 * Mouse endpoint scatter, CSS px per axis, derived so that a 48×48 px target
 * gives Findlater's observed error rate:  per-axis miss q solves
 * (1 − q)² = 1 − e,  σ = 24 / Φ⁻¹(1 − q/2).
 */
export function mouseSigmaPx(age: number): number {
  const e = age >= 60 ? 0.0418 : 0.0289;
  const q = 1 - Math.sqrt(1 - e);
  return 24 / normInv(1 - q / 2);
}

export interface HitPrediction {
  pHit: number;
  pMiss: number;
  /** Probability of landing on a specific neighbour instead (if given). */
  pNeighbour?: number;
}

/** Probability of hitting a w×h target aimed at its centre. Units must match σ. */
export function hitProbability(w: number, h: number, sigma: number, lapse: number): number {
  return (1 - lapse) * intervalProb(-w / 2, w / 2, 0, sigma) * intervalProb(-h / 2, h / 2, 0, sigma);
}

/** Probability that an aim at (0,0) lands inside the rectangle [x0,x1]×[y0,y1]. */
export function landProbability(x0: number, x1: number, y0: number, y1: number, sigma: number): number {
  return intervalProb(x0, x1, 0, sigma) * intervalProb(y0, y1, 0, sigma);
}

/** Smallest square target (same units as σ) with miss probability ≤ pMax. */
export function minSizeForMissRate(pMax: number, sigma: number, lapse: number): number {
  const need = (1 - pMax) / (1 - lapse);
  if (need >= 1) return Number.POSITIVE_INFINITY;
  const perAxis = Math.sqrt(need);
  return 2 * sigma * normInv(0.5 + perAxis / 2);
}

/**
 * Fitts's law movement time, MT = a + b · log2(D/W + 1).
 * Older-adult parameters (Jastrzembski & Charness 2007, Model Human Processor
 * for older adults): slope 175 ms/bit vs 100 ms/bit for younger adults. The
 * intercept is set to 0 for young adults (relative predictions only), with
 * Sleimen-Malkoun et al. (2013b) reporting ≈ +400 ms at age 80 for older
 * adults; between 60 and 80 we interpolate (assumption, flagged).
 */
export function fittsMs(distance: number, width: number, age: number): number {
  const id = Math.log2(distance / Math.max(1e-6, width) + 1);
  const t = Math.min(1, Math.max(0, (age - 60) / 20));
  const slope = age >= 60 ? 175 : 100;
  const intercept = 400 * t;
  return intercept + slope * id;
}

/** Tap/click contact durations that a platform could misread as a long press.
 * Kobayashi 2011: older adults' tap contact 105 ms (SD 43) week 1, 114 ms
 * (SD 76) week 2. Probability a tap exceeds a long-press threshold, assuming
 * a log-normal contact time matched to those moments. */
export function longPressMisfireProb(thresholdMs: number, meanMs = 114, sdMs = 76): number {
  const s2 = Math.log(1 + (sdMs * sdMs) / (meanMs * meanMs));
  const mu = Math.log(meanMs) - s2 / 2;
  const z = (Math.log(thresholdMs) - mu) / Math.sqrt(s2);
  return 1 - normCdf(z);
}

/** Double-click: Hollinworth & Hwang — older adults' successful inter-click
 * interval 234 ms vs 152 ms; 68 % of older adults' errors came from the
 * pointer moving ≥ 5 px between the clicks. */
export const DOUBLE_CLICK = { olderIntervalMs: 234, youngerIntervalMs: 152, moveErrorShare: 0.68 } as const;
