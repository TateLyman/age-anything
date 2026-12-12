/**
 * Age profiles. A profile is a *typical* healthy person of that age — not a
 * patient. Eye conditions (cataract, AMD, glaucoma, diabetic retinopathy) are
 * opt-in extras because most older adults do not have them.
 *
 * Default age is 80: it is the oldest age at which nearly every model we use
 * is still *interpolated* from data (Pokorny lens data end at 80; MNREAD
 * norms at 81; Owsley's oldest decade is the 80s). Ages above that are
 * extrapolations and reports say so.
 */
import type { Correction } from "../science/vision.ts";

export interface AgeProfile {
  id: string;
  age: number;
  label: { en: string; ja: string };
  correction: Correction;
  /** Opt-in conditions; empty for typical ageing. */
  conditions: string[];
}

export const DEFAULT_AGE = 80;

/** The age above which at least one model is extrapolated. */
export const EXTRAPOLATION_AGE = 81;

export function profileFor(age: number, correction: Correction = "readers", conditions: string[] = []): AgeProfile {
  const a = Math.round(age);
  // Below ~45 people do not need near correction (accommodation ≥ 4.5 D).
  if (a < 45) correction = "none";
  return {
    id: `age-${a}${conditions.length ? `-${conditions.join("-")}` : ""}`,
    age: a,
    label: { en: `Age ${a}`, ja: `${a}歳` },
    correction,
    conditions,
  };
}

export const BANDS = [65, 75, 85] as const;

/** Parse "80", "65,75,85" or "bands". */
export function parseAges(s: string): number[] {
  if (s.trim() === "bands") return [...BANDS];
  const ages = s.split(",").map((x) => Number(x.trim()));
  for (const a of ages) if (!Number.isFinite(a) || a < 20 || a > 100) throw new Error(`Age must be a number between 20 and 100 (got "${s}")`);
  return ages;
}
