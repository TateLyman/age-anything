/**
 * Laplacian pyramid and Peli-style band-limited contrast.
 *
 * THE IDEA (Peli 1990, "Contrast in complex images", JOSA A 7(10):2032-2040)
 * A grating has one contrast. A web page does not: a thin grey caption has
 * low contrast at fine scales, a big button has high contrast at coarse
 * scales. Peli defined contrast *per spatial-frequency band and per location*:
 *
 *     c_k(x, y) = (band-pass image at scale k) / (low-pass image below k)
 *
 * i.e. "how much does this detail stand out from its local surround, at this
 * scale". We get the band-pass images from a Laplacian pyramid (Burt & Adelson
 * 1983): repeatedly blur-and-halve the image (Gaussian pyramid G_k), and keep
 * what each halving threw away (L_k = G_k − expand(G_{k+1})). Each L_k holds
 * roughly one octave of spatial frequencies, and summing them back rebuilds
 * the image exactly.
 *
 * Once contrast is expressed per band we can ask the question the
 * contrast-sensitivity function (CSF) answers: "is this contrast, at this
 * spatial frequency, above an older observer's threshold?" — and remove the
 * parts that are not. That is how the simulator makes faint fine detail
 * vanish without blurring bold large detail, which is what older eyes
 * actually do (a uniform blur would wrongly smear everything equally).
 */

/** 5-tap binomial kernel [1 4 6 4 1]/16, the classic Burt–Adelson generator.
 * Its frequency response is cos⁴(ω/2), which is used below to compute each
 * band's exact frequency response analytically. */
const K0 = 1 / 16;
const K1 = 4 / 16;
const K2 = 6 / 16;

export interface Plane {
  data: Float32Array;
  width: number;
  height: number;
}

function clampIdx(i: number, n: number): number {
  return i < 0 ? 0 : i >= n ? n - 1 : i;
}

/** Blur with the binomial kernel and keep every second pixel. */
export function reduce(p: Plane): Plane {
  const { data, width, height } = p;
  const w2 = Math.ceil(width / 2);
  const h2 = Math.ceil(height / 2);
  // Horizontal blur + decimate.
  const tmp = new Float32Array(w2 * height);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < w2; x++) {
      const cx = 2 * x;
      tmp[y * w2 + x] =
        K0 * data[row + clampIdx(cx - 2, width)]! +
        K1 * data[row + clampIdx(cx - 1, width)]! +
        K2 * data[row + cx]! +
        K1 * data[row + clampIdx(cx + 1, width)]! +
        K0 * data[row + clampIdx(cx + 2, width)]!;
    }
  }
  // Vertical blur + decimate.
  const out = new Float32Array(w2 * h2);
  for (let y = 0; y < h2; y++) {
    const cy = 2 * y;
    const r0 = clampIdx(cy - 2, height) * w2;
    const r1 = clampIdx(cy - 1, height) * w2;
    const r2 = cy * w2;
    const r3 = clampIdx(cy + 1, height) * w2;
    const r4 = clampIdx(cy + 2, height) * w2;
    for (let x = 0; x < w2; x++) {
      out[y * w2 + x] =
        K0 * tmp[r0 + x]! + K1 * tmp[r1 + x]! + K2 * tmp[r2 + x]! + K1 * tmp[r3 + x]! + K0 * tmp[r4 + x]!;
    }
  }
  return { data: out, width: w2, height: h2 };
}

/** Up-sample by 2 to (width × height): insert zeros between samples and blur
 * with 2× the binomial kernel per axis (so the inserted zeros are filled by
 * interpolation and overall brightness is preserved). */
export function expand(p: Plane, width: number, height: number): Plane {
  const { data, width: sw, height: sh } = p;
  // Horizontal: out(x) = 2 * sum_k K(k) * up(x - k), up(x) = src(x/2) if x even.
  const tmp = new Float32Array(width * sh);
  for (let y = 0; y < sh; y++) {
    const row = y * sw;
    for (let x = 0; x < width; x++) {
      let acc = 0;
      // Contributing source taps are those with x - k even, k in [-2, 2].
      if ((x & 1) === 0) {
        const s = x >> 1;
        acc = 2 * (K0 * data[row + clampIdx(s - 1, sw)]! + K2 * data[row + clampIdx(s, sw)]! + K0 * data[row + clampIdx(s + 1, sw)]!);
      } else {
        const s = (x - 1) >> 1;
        acc = 2 * (K1 * data[row + clampIdx(s, sw)]! + K1 * data[row + clampIdx(s + 1, sw)]!);
      }
      tmp[y * width + x] = acc;
    }
  }
  const out = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    if ((y & 1) === 0) {
      const s = y >> 1;
      const a = clampIdx(s - 1, sh) * width;
      const b = clampIdx(s, sh) * width;
      const c = clampIdx(s + 1, sh) * width;
      for (let x = 0; x < width; x++) {
        out[y * width + x] = 2 * (K0 * tmp[a + x]! + K2 * tmp[b + x]! + K0 * tmp[c + x]!);
      }
    } else {
      const s = (y - 1) >> 1;
      const a = clampIdx(s, sh) * width;
      const b = clampIdx(s + 1, sh) * width;
      for (let x = 0; x < width; x++) {
        out[y * width + x] = 2 * (K1 * tmp[a + x]! + K1 * tmp[b + x]!);
      }
    }
  }
  return { data: out, width, height };
}

export interface LaplacianPyramid {
  /** Band-pass levels, finest first. bands[k] has the size of Gaussian level k. */
  bands: Plane[];
  /** Low-pass residual (coarsest Gaussian level). */
  residual: Plane;
  /** Low-pass "local mean" for each band: expand(G_{k+1}) at band k's size. */
  localMean: Plane[];
}

/** Build a Laplacian pyramid with `levels` band-pass levels (or fewer if the
 * image becomes smaller than 4 pixels). */
export function buildPyramid(base: Plane, levels: number): LaplacianPyramid {
  const bands: Plane[] = [];
  const localMean: Plane[] = [];
  let g = base;
  for (let k = 0; k < levels; k++) {
    if (g.width < 4 || g.height < 4) break;
    const next = reduce(g);
    const up = expand(next, g.width, g.height);
    const band = new Float32Array(g.data.length);
    for (let i = 0; i < band.length; i++) band[i] = g.data[i]! - up.data[i]!;
    bands.push({ data: band, width: g.width, height: g.height });
    localMean.push(up);
    g = next;
  }
  return { bands, residual: g, localMean };
}

/** Inverse of {@link buildPyramid}: G_k = L_k + expand(G_{k+1}). Exact when
 * the bands are unmodified (tested in test/pyramid.test.ts). */
export function collapsePyramid(bands: Plane[], residual: Plane): Plane {
  let g = residual;
  for (let k = bands.length - 1; k >= 0; k--) {
    const b = bands[k]!;
    const up = expand(g, b.width, b.height);
    const out = new Float32Array(b.data.length);
    for (let i = 0; i < out.length; i++) out[i] = b.data[i]! + up.data[i]!;
    g = { data: out, width: b.width, height: b.height };
  }
  return g;
}

/**
 * Analytic frequency response of band k for a grating of angular frequency
 * ω (radians per *original* pixel), ignoring aliasing:
 *
 *   B(ω)   = cos⁴(ω/2)                       (binomial kernel)
 *   LP_k   = Π_{j<k} B(2^j ω)                (k blur-and-halve steps)
 *   H_k(ω) = LP_k(ω) · (1 − B(2^k ω)²)       (minus the expanded next level)
 */
export function bandResponse(k: number, omega: number): number {
  const B = (w: number) => Math.cos(w / 2) ** 4;
  let lp = 1;
  for (let j = 0; j < k; j++) {
    const w = 2 ** j * omega;
    if (w >= Math.PI) return 0; // beyond Nyquist of that level
    lp *= B(w);
  }
  const wk = 2 ** k * omega;
  const bk = wk >= Math.PI ? 0 : B(wk);
  return lp * (1 - bk * bk);
}

/**
 * Representative frequency and gain of band k.
 *
 * Band 0 is a high-pass band whose response keeps rising up to the Nyquist
 * limit, so its literal peak (0.5 cycles/pixel) is a poor summary. We use the
 * response-weighted *log-frequency centroid* instead — the frequency at the
 * band's "centre of mass" on a log axis, which is how octave bands are
 * normally labelled — and report the response there as the band gain.
 * Cached; computed numerically from {@link bandResponse}.
 */
const peakCache = new Map<number, { cyclesPerPixel: number; gain: number }>();
export function bandPeak(k: number): { cyclesPerPixel: number; gain: number } {
  const hit = peakCache.get(k);
  if (hit) return hit;
  let wsum = 0;
  let lsum = 0;
  const N = 8000;
  for (let i = 1; i <= N; i++) {
    // Integrate on a log-frequency grid from 1e-4 to 0.5 cycles/pixel.
    const lf = Math.log(1e-4) + ((Math.log(0.5) - Math.log(1e-4)) * i) / N;
    const g = bandResponse(k, 2 * Math.PI * Math.exp(lf));
    wsum += g;
    lsum += g * lf;
  }
  const f = Math.exp(lsum / wsum);
  const best = { cyclesPerPixel: f, gain: bandResponse(k, 2 * Math.PI * f) };
  peakCache.set(k, best);
  return best;
}
