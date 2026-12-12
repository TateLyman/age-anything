/**
 * The ageing eye, as equations. Each function is one published model;
 * SCIENCE.md gives the derivation, sources and uncertainty for each.
 *
 * Reference observer: the person LOOKING at our output is assumed to be about
 * 25 years old. Wherever a stage is physical (lens filtering, straylight) we
 * simulate only the DIFFERENCE between the older eye and that young eye,
 * because the viewer's own young eye will add its own share.
 */
import { CONE_LMS, POKORNY_TL1, POKORNY_TL2, PRIMARY_SPD, WAVELENGTHS } from "./data/spectral.ts";

export const REFERENCE_AGE = 25;

// ---------------------------------------------------------------------------
// 1. Pupil size — Watson & Yellott 2012, "A unified formula for light-adapted
//    pupil size", J Vision 12(10):12. (Formula verified in three independent
//    secondary sources; our implementation reproduces Strasburger et al.'s
//    check value of 3.34 mm for a 40-year-old, 28° field, 100 cd/m².)
// ---------------------------------------------------------------------------

/** Pupil diameter (mm). L: adapting luminance cd/m²; areaDeg2: adapting
 * field area in deg²; age in years; eyes: 1 or 2. */
export function pupilDiameterMm(L: number, areaDeg2: number, age: number, eyes: 1 | 2 = 2): number {
  const M = eyes === 2 ? 1 : 0.1;
  const F = L * areaDeg2 * M;
  const q = (F / 846) ** 0.41;
  const dSD = 7.75 - 5.75 * (q / (q + 2)); // Stanley & Davies 1995
  return dSD + (age - 28.58) * (0.02132 - 0.009562 * dSD);
}

/** Area (deg²) of a circular field of the given diameter in degrees. */
export function circleAreaDeg2(diameterDeg: number): number {
  return Math.PI * (diameterDeg / 2) ** 2;
}

// ---------------------------------------------------------------------------
// 2. Lens optical density — Pokorny, Smith & Lutze 1987, Appl Opt 26:1437.
//    D(λ,A) = TL1(λ)·[1 + 0.02(A−32)] + TL2(λ)          20 ≤ A ≤ 60
//    D(λ,A) = TL1(λ)·[1.56 + 0.0667(A−60)] + TL2(λ)     A > 60
//    Defined to 80 y; beyond 80 we extrapolate the same line (flagged).
// ---------------------------------------------------------------------------

export function lensAgeFactor(age: number): number {
  const a = Math.max(20, age);
  return a <= 60 ? 1 + 0.02 * (a - 32) : 1.56 + 0.0667 * (a - 60);
}

/** Lens optical density at wavelength index i of the spectral grid. */
export function lensDensity(i: number, age: number): number {
  return POKORNY_TL1[i]! * lensAgeFactor(age) + POKORNY_TL2[i]!;
}

type Mat3 = [number, number, number, number, number, number, number, number, number];

function mul3(a: Mat3, b: Mat3): Mat3 {
  const o = new Array(9).fill(0) as Mat3;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) o[r * 3 + c] = o[r * 3 + c]! + a[r * 3 + k]! * b[k * 3 + c]!;
  return o;
}

export function inv3(m: Mat3): Mat3 {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, -(a * f - c * d) / det, C / det, -(a * h - b * g) / det, (a * e - b * d) / det];
}

/** 3×3 matrix: linear RGB of the model display -> cone (L,M,S) excitation,
 * with extra lens filtering 10^-(D(λ,age) − D(λ,refAge)). */
export function rgbToLmsMatrix(age: number, refAge = REFERENCE_AGE): Mat3 {
  const m = new Array(9).fill(0) as Mat3;
  for (let i = 0; i < WAVELENGTHS.length; i++) {
    const t = age === refAge ? 1 : 10 ** -(lensDensity(i, age) - lensDensity(i, refAge));
    for (let cone = 0; cone < 3; cone++) {
      for (let p = 0; p < 3; p++) m[cone * 3 + p] = m[cone * 3 + p]! + PRIMARY_SPD[p]![i]! * CONE_LMS[i]![cone]! * t;
    }
  }
  return m;
}

/**
 * The lens stage as one RGB->RGB matrix that a young viewer should see:
 *   1. RGB -> cone excitations of the OLDER eye (extra lens filtering),
 *   2. von Kries adaptation: scale each cone class so display white gives
 *      the same excitation as for the young eye — older adults' perceived
 *      white does not shift with age (Werner & Schefrin 1993),
 *   3. back to RGB through the YOUNG eye's cone matrix.
 * Result: white stays white; saturated blues get darker relative to white;
 * nothing turns "sepia".
 *
 * Also returns the un-adapted cone attenuation of white (retinal
 * illuminance loss per cone class), used for low-light effects.
 */
export function lensRgbMatrix(age: number): { matrix: Mat3; whiteAttenuation: [number, number, number] } {
  const young = rgbToLmsMatrix(REFERENCE_AGE);
  const old = rgbToLmsMatrix(age);
  const white = (m: Mat3) => [m[0] + m[1] + m[2], m[3] + m[4] + m[5], m[6] + m[7] + m[8]] as const;
  const wy = white(young);
  const wo = white(old);
  const vk: Mat3 = [wy[0] / wo[0], 0, 0, 0, wy[1] / wo[1], 0, 0, 0, wy[2] / wo[2]];
  return {
    matrix: mul3(inv3(young), mul3(vk, old)),
    whiteAttenuation: [wo[0] / wy[0], wo[1] / wy[1], wo[2] / wy[2]],
  };
}

// ---------------------------------------------------------------------------
// 3. Accommodation and defocus.
//    Amplitude: Hofstetter (1950) mean 18.5 − 0.30·age D, clamped at 0
//    (quoted secondary). Measured data (Anderson & Stuebing 2014, primary)
//    show ≈ 0.3 D objective amplitude at 51–64 y, i.e. none left at 65+.
//    Blur-disk angle (Strasburger, Bach & Heinrich 2018): b[deg] = 0.057·p[mm]·ΔD.
// ---------------------------------------------------------------------------

export type Correction = "none" | "readers" | "progressive";

export interface DefocusOptions {
  correction: Correction;
  /** Reading-glasses add, dioptres (ASSUMPTION default +2.50 D). */
  readersAddD?: number;
  /** Depth-of-focus tolerance each side, dioptres (ASSUMPTION default 0.5 D;
   *  Anderson's subjective 51–64 y amplitude 0.48 D supports this order). */
  depthOfFocusD?: number;
}

export function accommodationAmplitudeD(age: number): number {
  return Math.max(0, 18.5 - 0.3 * age);
}

/** Residual defocus (D) when viewing at distanceM.
 * The eye (distance-corrected) can focus sharply on any vergence in
 * [addD, addD + amplitude]; we add the depth-of-focus tolerance on both sides. */
export function defocusD(age: number, distanceM: number, o: DefocusOptions): number {
  const demand = 1 / distanceM;
  const amp = accommodationAmplitudeD(age);
  const dof = o.depthOfFocusD ?? 0.5;
  // Progressive lenses: an intermediate zone covers screen distances. We
  // model "correct" focus (only depth of focus limits), the best case.
  if (o.correction === "progressive") return 0;
  const add = o.correction === "readers" ? (o.readersAddD ?? 2.5) : 0;
  const lo = add - dof; // farthest vergence in focus (dioptres)
  const hi = add + amp + dof; // nearest vergence in focus
  if (demand < lo) return lo - demand;
  if (demand > hi) return demand - hi;
  return 0;
}

/** Geometric blur-disk diameter in arcmin. */
export function blurDiskArcmin(pupilMm: number, defocus: number): number {
  return 0.057 * pupilMm * defocus * 60;
}

// ---------------------------------------------------------------------------
// 4. Intraocular straylight — CIE General Disability Glare Equation
//    (CIE 146:2002, Vos & van den Berg), valid 0.1°–100°, PSF in sr⁻¹:
//      PSF(θ,A,p) = 10/θ³ + (5/θ² + 0.1p/θ)·[1 + (A/62.5)⁴] + 0.0025p
//    Only the age-dependent term differs between an old and a young eye, so
//    the EXTRA straylight of the older eye is exactly
//      ΔPSF(θ) = (5/θ² + 0.1p/θ) · [(A/62.5)⁴ − (A_ref/62.5)⁴].
// ---------------------------------------------------------------------------

export function straylightDeltaPsf(thetaDeg: number, age: number, pigmentation = 0.5, refAge = REFERENCE_AGE): number {
  const da = (age / 62.5) ** 4 - (refAge / 62.5) ** 4;
  if (da <= 0) return 0;
  return (5 / (thetaDeg * thetaDeg) + (0.1 * pigmentation) / thetaDeg) * da;
}

/** Full CIE PSF (used for the straylight-parameter validation, log s). */
export function straylightPsf(thetaDeg: number, age: number, pigmentation = 0.5): number {
  return 10 / thetaDeg ** 3 + (5 / thetaDeg ** 2 + (0.1 * pigmentation) / thetaDeg) * (1 + (age / 62.5) ** 4) + 0.0025 * pigmentation;
}

// ---------------------------------------------------------------------------
// 5. Contrast sensitivity.
//    Young reference: truncated log-parabola fitted (research/vision.md §4)
//    to Owsley, Sekuler & Siemsen 1983 data for observers in their 20s
//    (γmax 234, fmax 3.15 cpd, FWHM 2.70 octaves; fit RMSE 0.028 log).
//    Ageing NEURAL loss: Mantiuk & Ramponi (age-dependent visibility model),
//      log10 ΔS = −0.00195 · log2(f + 0.75) · max(age − 24, 0),
//    fitted AFTER their optical (glare, lens, pupil) model — which is why we
//    can apply it on top of our optical stages without double counting.
//    The Owsley 60s/70s/80s data are held out for validation.
// ---------------------------------------------------------------------------

/** truncation 0.94 log: chosen so the low-frequency plateau equals Owsley's
 * 20s value at 0.5 cpd (27.1 → log10(234/27.1) = 0.94); the parabola itself
 * was fitted to 1–16 cpd. */
export const YOUNG_CSF = { gammaMax: 234, fMax: 3.15, fwhmOctaves: 2.7, truncation: 0.94 } as const;

/** Young-adult contrast sensitivity at f cycles/degree. */
export function csfYoung(f: number): number {
  const { gammaMax, fMax, fwhmOctaves, truncation } = YOUNG_CSF;
  const beta = fwhmOctaves * Math.log10(2); // FWHM in log10 units
  const x = (Math.log10(Math.max(1e-3, f)) - Math.log10(fMax)) / (0.5 * beta);
  let logS = Math.log10(gammaMax) + Math.log10(0.5) * x * x;
  // Low-frequency truncation: sensitivity does not drop more than
  // `truncation` log units below the peak on the low side.
  if (f < fMax) logS = Math.max(logS, Math.log10(gammaMax) - truncation);
  return 10 ** logS;
}

/** Slope of the neural-loss term (log10 units per year per log2 cpd).
 * Mantiuk & Ramponi's published value is 0.00195. With it, our end-to-end
 * simulator under-predicts the high-frequency loss in Owsley et al. 1983
 * (held-out 80s group RMSE 0.249 log). We therefore re-fit β only, keeping
 * their functional form, END-TO-END on the 60s and 70s groups
 * (scripts/calibrate-csf.ts): β = 0.0034, training RMSE 0.108 log, held-out
 * 80s RMSE 0.161 log. See SCIENCE.md §CSF and PROOF.md. */
export const MANTIUK_BETA = 0.00195;
export const FITTED_BETA = 0.0034;
let neuralBeta = FITTED_BETA;
/** Override β (used by the calibration script and the ablation runner). */
export function setNeuralLossBeta(beta: number): void {
  neuralBeta = beta;
}
export function getNeuralLossBeta(): number {
  return neuralBeta;
}

export function neuralLossLog10(f: number, age: number): number {
  return -neuralBeta * Math.log2(f + 0.75) * Math.max(age - 24, 0);
}

/** Older observer's NEURAL contrast sensitivity (optics simulated separately). */
export function csfNeural(f: number, age: number): number {
  return csfYoung(f) * 10 ** (neuralLossLog10(f, age) - neuralLossLog10(f, REFERENCE_AGE));
}

/** Owsley et al. 1983 contrast sensitivity by decade, as transcribed by
 * Shao et al. 2024 (arXiv:2407.21767, Table 2). Held-out validation data. */
export const OWSLEY_1983: Record<string, { age: number; cs: [number, number][] }> = {
  "20s": {
    age: 25,
    cs: [
      [0.5, 27.1],
      [1, 83.56],
      [2, 187.5],
      [4, 250.61],
      [8, 110.92],
      [16, 29.31],
    ],
  },
  "60s": {
    age: 65,
    cs: [
      [0.5, 24.49],
      [1, 81.66],
      [2, 145.88],
      [4, 112.2],
      [8, 50.93],
      [16, 11.14],
    ],
  },
  "70s": {
    age: 75,
    cs: [
      [0.5, 26.3],
      [1, 87.1],
      [2, 110.15],
      [4, 77.45],
      [8, 29.38],
      [16, 7.48],
    ],
  },
  "80s": {
    age: 85,
    cs: [
      [0.5, 27.1],
      [1, 88.31],
      [2, 115.35],
      [4, 55.85],
      [8, 22.91],
      [16, 5.12],
    ],
  },
};

// ---------------------------------------------------------------------------
// 6. Colour discrimination — Shinomori, Panorgias & Werner 2016, JOSA A
//    33(3):A65, Cambridge Colour Test, 162 observers aged 16–88 (primary).
//    Vector length (u′v′ × 10⁻⁴):
//      protan  47.0 + 0.409 (A−20)
//      deutan  45.6 + 0.468 (A−20)
//      tritan  72.4 + 0.992 (A−20)            A ≤ 67.7
//              119.7 + 10.02 (A−67.7)         A > 67.7   (data to 88 y)
// ---------------------------------------------------------------------------

export function cctThreshold(axis: "protan" | "deutan" | "tritan", age: number): number {
  const a = Math.max(16, age);
  if (axis === "protan") return 47.0 + 0.409 * (a - 20);
  if (axis === "deutan") return 45.6 + 0.468 * (a - 20);
  return a <= 67.7 ? 72.4 + 0.992 * (a - 20) : 119.7 + 10.02 * (a - 67.7);
}

export function colorThresholdMultiplier(axis: "protan" | "deutan" | "tritan", age: number): number {
  return cctThreshold(axis, age) / cctThreshold(axis, REFERENCE_AGE);
}

// ---------------------------------------------------------------------------
// 7. Screen reflections — effective contrast (L_on + A)/(L_off + A) with
//    reflected luminance A = R·E/π for a diffusely reflecting screen of
//    reflectance R under illuminance E. Typical phone reflectance ≈ 4.4 %
//    (research/vision.md §11).
// ---------------------------------------------------------------------------

export const AMBIENT = {
  office: { lux: 500, label: { en: "office light", ja: "室内照明" } },
  daylight: { lux: 10000, label: { en: "outdoors in shade", ja: "屋外（日陰）" } },
  sunlight: { lux: 100000, label: { en: "direct sunlight", ja: "直射日光" } },
} as const;

export function reflectedLuminance(lux: number, reflectance = 0.044): number {
  return (reflectance * lux) / Math.PI;
}
