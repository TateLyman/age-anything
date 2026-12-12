/**
 * The vision pipeline: turn what a young viewer sees into an image that,
 * shown to that young viewer, conveys what an older eye receives.
 *
 * Stages in the order light travels (each can be switched off for ablation):
 *
 *   ambient   screen reflections add a uniform veil         (situational)
 *   lens      ageing lens filters light; white re-adapted   (Pokorny 1987)
 *   scatter   extra intraocular straylight of the older eye (CIE 146:2002)
 *   defocus   presbyopic blur at the real viewing distance  (Hofstetter;
 *             Watson & Yellott pupil; Strasburger blur-disk)
 *   csf       neural contrast loss per spatial-frequency band
 *             (Peli band contrast; Mantiuk & Ramponi neural loss)
 *   color     colour-discrimination loss per opponent axis  (Shinomori 2016)
 *
 * Everything works in linear light on Float32 planes; see image.ts for why.
 */
import { CMF_XYZ_2012, CONE_LMS, PRIMARY_SPD, WAVELENGTHS } from "../science/data/spectral.ts";
import {
  blurDiskArcmin,
  cctThreshold,
  circleAreaDeg2,
  csfNeural,
  csfYoung,
  type Correction,
  defocusD,
  inv3,
  lensRgbMatrix,
  pupilDiameterMm,
  REFERENCE_AGE,
  reflectedLuminance,
  rgbToLmsMatrix,
  straylightDeltaPsf,
} from "../science/vision.ts";
import { makeRadialConvolver } from "./fft.ts";
import { diskBlur, downsample, gaussianBlur, upsample } from "./filters.ts";
import { type LinearImage, type RgbaImage, cloneLinear, toLinear, toRgba } from "./image.ts";
import { type Plane, bandPeak, buildPyramid, collapsePyramid } from "./pyramid.ts";

export type Stage = "ambient" | "lens" | "scatter" | "defocus" | "csf" | "color";
export const ALL_STAGES: Stage[] = ["ambient", "lens", "scatter", "defocus", "csf", "color"];

export interface VisionParams {
  age: number;
  /** Image pixels per degree of visual angle. */
  pixelsPerDegree: number;
  viewingDistanceCm: number;
  displayWhiteCdM2: number;
  /** Angular diameter of the screen (adapting field for the pupil), degrees. */
  screenDiameterDeg: number;
  correction: Correction;
  readersAddD?: number;
  depthOfFocusD?: number;
  ambientLux: number;
  screenReflectance?: number;
  /** Iris pigmentation for straylight (0 dark … 1 blue-green). */
  pigmentation?: number;
  stages?: Stage[];
  /** How sub-/supra-threshold contrast is mapped (ablation option). */
  csfMode?: "subtractive" | "hard";
}

export interface VisionSummary {
  age: number;
  pupilMm: number;
  defocusD: number;
  blurArcmin: number;
  blurRadiusPx: number;
  lensWhiteAttenuation: [number, number, number];
  straylightFraction: number;
  ambientVeilRel: number;
  /** Spatial frequency (cpd) at the centre of each processed band. */
  bandCpd: number[];
  /** Fraction of band contrast threshold raised (old/young) per band. */
  bandThresholdRatio: number[];
  colorThresholds: { lYoung: number; lOld: number; sYoung: number; sOld: number };
  stages: Stage[];
  ms: Record<string, number>;
}

// ---------- colour spaces for the neural stage ----------
// MacLeod–Boynton-style coordinates built from the Stockman–Sharpe cones:
//   Y = 0.689903·L + 0.348322·M   (CIE 2006 luminance weighting)
//   l = 0.689903·L / Y,   s = S / Y
// Y carries luminance contrast; l (red–green) and s (blue–yellow) carry
// chromatic contrast. Ageing affects them very differently, so we process
// them separately.
const KL = 0.689903;
const KM = 0.348322;

interface ConeSpace {
  rgbToLms: number[];
  lmsToRgb: number[];
  /** White's cone excitation, used to normalise so white = (1,1,1)·scale. */
}

let coneSpaceCache: ConeSpace | undefined;
function coneSpace(): ConeSpace {
  if (!coneSpaceCache) {
    const m = rgbToLmsMatrix(REFERENCE_AGE);
    coneSpaceCache = { rgbToLms: m, lmsToRgb: inv3(m) };
  }
  return coneSpaceCache;
}

/**
 * Convert a Cambridge-Colour-Test threshold (vector length in u′v′ × 10⁻⁴)
 * along a confusion axis into a threshold in our l or s coordinate, by
 * numerically changing only one cone class around display white until the
 * u′v′ shift equals the threshold. (Confusion lines are, by definition,
 * lines along which only one cone class's excitation changes.)
 */
const thresholdCache = new Map<string, number>();
export function coneAxisThreshold(axis: "protan" | "deutan" | "tritan", age: number): number {
  const key = `${axis}:${age}`;
  const hit = thresholdCache.get(key);
  if (hit !== undefined) return hit;
  // LMS -> XYZ for the model display: XYZ = Mxyz · RGB, LMS = Mlms · RGB.
  const mx = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < WAVELENGTHS.length; i++) for (let r = 0; r < 3; r++) for (let p = 0; p < 3; p++) mx[r * 3 + p]! += PRIMARY_SPD[p]![i]! * CMF_XYZ_2012[i]![r]!;
  const { rgbToLms, lmsToRgb } = coneSpace();
  const apply = (m: number[], v: number[]) => [0, 1, 2].map((r) => m[r * 3]! * v[0]! + m[r * 3 + 1]! * v[1]! + m[r * 3 + 2]! * v[2]!);
  const lmsW = apply(rgbToLms, [1, 1, 1]);
  const uv = (lms: number[]) => {
    const [X, Y, Z] = apply(mx, apply(lmsToRgb, lms));
    const d = X! + 15 * Y! + 3 * Z!;
    return [(4 * X!) / d, (9 * Y!) / d];
  };
  const coord = (lms: number[]) => {
    const Y = KL * lms[0]! + KM * lms[1]!;
    return axis === "tritan" ? lms[2]! / Y : (KL * lms[0]!) / Y;
  };
  const cone = axis === "protan" ? 0 : axis === "deutan" ? 1 : 2;
  const target = cctThreshold(axis, age) * 1e-4;
  const uv0 = uv(lmsW);
  // u′v′ shift is ~linear in the cone change for small changes: bisection.
  let lo = 0;
  let hi = 0.5;
  for (let it = 0; it < 60; it++) {
    const mid = (lo + hi) / 2;
    const v = lmsW.slice();
    v[cone] = v[cone]! * (1 + mid);
    const u1 = uv(v);
    const d = Math.hypot(u1[0]! - uv0[0]!, u1[1]! - uv0[1]!);
    if (d < target) lo = mid;
    else hi = mid;
  }
  const v = lmsW.slice();
  v[cone] = v[cone]! * (1 + lo);
  const t = Math.abs(coord(v) - coord(lmsW));
  thresholdCache.set(key, t);
  return t;
}

/** Smooth max(0, x) with knee width k (keeps the output free of speckle
 * where contrast hovers around threshold). */
function softPlus(x: number, k: number): number {
  return 0.5 * (x + Math.sqrt(x * x + k * k));
}

/**
 * Map a contrast c (in grating-equivalent units) seen by the OLDER observer
 * to the contrast the YOUNG viewer must be shown so that it is equally far
 * above their own threshold:
 *     |c_out| ≈ max(0, |c| − (T_old − T_young))
 * Sub-threshold detail vanishes; contrast far above threshold is unchanged
 * (contrast constancy, Georgeson & Sullivan 1975). "hard" mode is Peli's
 * simpler rule (zero below T_old, unchanged above), kept for ablation.
 */
export function mapContrast(c: number, tOld: number, tYoung: number, mode: "subtractive" | "hard"): number {
  const a = Math.abs(c);
  if (mode === "hard") return a < tOld ? 0 : c;
  const d = Math.max(0, tOld - tYoung);
  if (d === 0) return c;
  const k = 0.5 * tOld;
  const out = softPlus(a - d, k) - softPlus(-d, k);
  return Math.sign(c) * Math.max(0, out);
}

/** Apply band-wise thresholding to one plane. `contrastOf` maps a band value
 * and its local mean to a contrast; `fromContrast` maps back. */
function thresholdBands(
  plane: Plane,
  ppd: number,
  thresholds: (cpd: number) => { tOld: number; tYoung: number },
  kind: "luminance" | "chroma",
  mode: "subtractive" | "hard",
  summary?: { bandCpd: number[]; ratio: number[] },
): Plane {
  // Levels: down to ~0.25 cpd band centres or tiny images.
  let levels = 0;
  while (levels < 9 && bandPeak(levels).cyclesPerPixel * ppd > 0.25) levels++;
  const pyr = buildPyramid(plane, levels);
  for (let k = 0; k < pyr.bands.length; k++) {
    const { cyclesPerPixel, gain } = bandPeak(k);
    const cpd = cyclesPerPixel * ppd;
    const { tOld, tYoung } = thresholds(cpd);
    if (summary) {
      summary.bandCpd.push(cpd);
      summary.ratio.push(tOld / tYoung);
    }
    const band = pyr.bands[k]!.data;
    const mean = pyr.localMean[k]!.data;
    for (let i = 0; i < band.length; i++) {
      const v = band[i]!;
      if (v === 0) continue;
      // Luminance: Peli contrast = band / local mean luminance.
      // Chroma: the band of a chromaticity coordinate is already a
      // difference in that coordinate, i.e. a chromatic contrast.
      const denom = kind === "luminance" ? Math.max(1e-4, mean[i]!) : 1;
      const c = v / denom / gain; // grating-equivalent contrast
      const out = mapContrast(c, tOld, tYoung, mode);
      band[i] = out * gain * denom;
    }
  }
  return collapsePyramid(pyr.bands, pyr.residual);
}

export function simulateVision(input: RgbaImage | LinearImage, p: VisionParams): { image: LinearImage; summary: VisionSummary } {
  const ms: Record<string, number> = {};
  let t = performance.now();
  const lap = (name: string) => {
    const now = performance.now();
    ms[name] = now - t;
    t = now;
  };
  const stages = new Set(p.stages ?? ALL_STAGES);
  const img = "data" in input ? toLinear(input) : cloneLinear(input);
  const { width: W, height: H } = img;
  const n = W * H;
  const ppd = p.pixelsPerDegree;
  const planes = [img.r, img.g, img.b];

  // Pupil: adapting field = the screen; adapting luminance ≈ half of white
  // (a typical page's mean), plus reflections.
  const ambientRel = stages.has("ambient") ? reflectedLuminance(p.ambientLux, p.screenReflectance) / p.displayWhiteCdM2 : 0;
  const adaptL = p.displayWhiteCdM2 * (0.5 + ambientRel);
  const pupilMm = pupilDiameterMm(adaptL, circleAreaDeg2(p.screenDiameterDeg), p.age);

  // ---- ambient reflections ----
  if (ambientRel > 0) {
    const s = 1 / (1 + ambientRel);
    for (const pl of planes) for (let i = 0; i < n; i++) pl[i] = (pl[i]! + ambientRel) * s;
  }
  lap("ambient");

  // ---- lens ----
  const lens = lensRgbMatrix(p.age);
  if (stages.has("lens")) {
    const m = lens.matrix;
    for (let i = 0; i < n; i++) {
      const r = img.r[i]!;
      const g = img.g[i]!;
      const b = img.b[i]!;
      img.r[i] = m[0] * r + m[1] * g + m[2] * b;
      img.g[i] = m[3] * r + m[4] * g + m[5] * b;
      img.b[i] = m[6] * r + m[7] * g + m[8] * b;
    }
  }
  lap("lens");

  // ---- intraocular straylight (extra veil of the older eye) ----
  let straylightFraction = 0;
  if (stages.has("scatter")) {
    // The veil is very smooth, so compute it on a coarse grid of ~0.2°
    // pixels. (Light scattered by less than ~0.2° stays within the same
    // coarse pixel, i.e. is treated as not scattered — a small, documented
    // underestimate of the near-angle veil.)
    const f = Math.max(1, Math.round(ppd * 0.2));
    const degPerPx = f / ppd;
    const omega = (degPerPx * (Math.PI / 180)) ** 2; // solid angle per small pixel, sr
    const sw = Math.ceil(W / f);
    const sh = Math.ceil(H / f);
    // Beyond the screen is a dark surround (zero), so the kernel never needs
    // to reach further than the screen's own diagonal; CIE validity ends at 100°.
    const radiusPx = Math.min(100 / degPerPx, Math.hypot(sw, sh));
    const kernel = (r: number) => (r < 0.5 ? 0 : straylightDeltaPsf(Math.max(0.1, r * degPerPx), p.age, p.pigmentation) * omega);
    const conv = makeRadialConvolver(sw, sh, kernel, radiusPx);
    // Veil a uniform screen would produce at each point. Dividing by
    // (1 + that) keeps uniform areas unchanged — the eye adapts to the
    // overall level — so only *contrast* is lost, as it should be.
    const norm = conv(new Float32Array(sw * sh).fill(1));
    straylightFraction = norm[(sh >> 1) * sw + (sw >> 1)]!;
    const normUp = upsample(norm, sw, sh, f, W, H);
    for (const pl of planes) {
      const s = downsample(pl, W, H, f);
      const up = upsample(conv(s.data), sw, sh, f, W, H);
      for (let i = 0; i < n; i++) pl[i] = (pl[i]! + up[i]!) / (1 + normUp[i]!);
    }
  }
  lap("scatter");

  // ---- defocus ----
  const dD = defocusD(p.age, p.viewingDistanceCm / 100, { correction: p.correction, readersAddD: p.readersAddD, depthOfFocusD: p.depthOfFocusD });
  const blurArcmin = blurDiskArcmin(pupilMm, dD);
  const blurRadiusPx = ((blurArcmin / 60) * ppd) / 2;
  if (stages.has("defocus") && blurRadiusPx >= 0.5) {
    // Uniform disk (geometric optics), edges softened slightly for natural
    // aberrations and diffraction (σ = 15 % of the radius — an assumption).
    for (let c = 0; c < 3; c++) {
      const blurred = gaussianBlur(diskBlur(planes[c]!, W, H, blurRadiusPx), W, H, Math.max(0.5, 0.15 * blurRadiusPx));
      planes[c]!.set(blurred);
    }
  }
  lap("defocus");

  // ---- neural stage: luminance CSF + colour discrimination ----
  const bandCpd: number[] = [];
  const bandRatio: number[] = [];
  const lYoung = (coneAxisThreshold("protan", REFERENCE_AGE) + coneAxisThreshold("deutan", REFERENCE_AGE)) / 2;
  const lOld = (coneAxisThreshold("protan", p.age) + coneAxisThreshold("deutan", p.age)) / 2;
  const sYoung = coneAxisThreshold("tritan", REFERENCE_AGE);
  const sOld = coneAxisThreshold("tritan", p.age);
  if (stages.has("csf") || stages.has("color")) {
    const { rgbToLms: m, lmsToRgb: mi } = coneSpace();
    const Y = new Float32Array(n);
    const lc = new Float32Array(n);
    const sc = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const r = img.r[i]!;
      const g = img.g[i]!;
      const b = img.b[i]!;
      const L = m[0]! * r + m[1]! * g + m[2]! * b;
      const M = m[3]! * r + m[4]! * g + m[5]! * b;
      const S = m[6]! * r + m[7]! * g + m[8]! * b;
      const y = Math.max(1e-6, KL * L + KM * M);
      Y[i] = y;
      lc[i] = (KL * L) / y;
      sc[i] = S / y;
    }
    const mode = p.csfMode ?? "subtractive";
    let Yo: Float32Array = Y;
    if (stages.has("csf")) {
      Yo = thresholdBands(
        { data: Y, width: W, height: H },
        ppd,
        (cpd) => ({ tOld: 1 / csfNeural(cpd, p.age), tYoung: 1 / csfYoung(cpd) }),
        "luminance",
        mode,
        { bandCpd, ratio: bandRatio },
      ).data;
    }
    let lo: Float32Array = lc;
    let so: Float32Array = sc;
    if (stages.has("color")) {
      lo = thresholdBands({ data: lc, width: W, height: H }, ppd, () => ({ tOld: lOld, tYoung: lYoung }), "chroma", mode).data;
      so = thresholdBands({ data: sc, width: W, height: H }, ppd, () => ({ tOld: sOld, tYoung: sYoung }), "chroma", mode).data;
    }
    for (let i = 0; i < n; i++) {
      const y = Math.max(0, Yo[i]!);
      const L = (lo[i]! * y) / KL;
      const M = ((1 - lo[i]!) * y) / KM;
      const S = so[i]! * y;
      img.r[i] = mi[0]! * L + mi[1]! * M + mi[2]! * S;
      img.g[i] = mi[3]! * L + mi[4]! * M + mi[5]! * S;
      img.b[i] = mi[6]! * L + mi[7]! * M + mi[8]! * S;
    }
  }
  lap("neural");

  return {
    image: img,
    summary: {
      age: p.age,
      pupilMm,
      defocusD: dD,
      blurArcmin,
      blurRadiusPx,
      lensWhiteAttenuation: lens.whiteAttenuation,
      straylightFraction,
      ambientVeilRel: ambientRel,
      bandCpd,
      bandThresholdRatio: bandRatio,
      colorThresholds: { lYoung, lOld, sYoung, sOld },
      stages: [...stages],
      ms,
    },
  };
}

export function simulateToRgba(input: RgbaImage, p: VisionParams): { image: RgbaImage; linear: LinearImage; summary: VisionSummary } {
  const { image, summary } = simulateVision(input, p);
  return { image: toRgba(image), linear: image, summary };
}
