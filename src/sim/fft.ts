/**
 * A small, dependency-free radix-2 FFT and FFT-based 2-D convolution.
 *
 * We only need FFTs for one job: the light that scatters inside an older eye
 * spreads over tens of degrees, i.e. a convolution kernel hundreds of pixels
 * wide. Convolving directly would cost (kernel area) per pixel; via the FFT
 * the cost is O(N log N) whatever the kernel size. The scatter is computed on
 * a down-sampled image (the veil is very smooth), so sizes stay small and a
 * simple textbook implementation is fast enough and easy to audit.
 */

export function nextPow2(n: number): number {
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}

/** In-place iterative Cooley–Tukey FFT on separate real/imag arrays.
 * `inverse` computes the unscaled inverse (caller divides by n). */
export function fft1d(re: Float64Array, im: Float64Array, inverse = false): void {
  const n = re.length;
  if (n <= 1) return;
  if ((n & (n - 1)) !== 0) throw new Error(`fft1d: length ${n} is not a power of two`);
  // Bit-reversal permutation.
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i]!;
      re[i] = re[j]!;
      re[j] = t;
      t = im[i]!;
      im[i] = im[j]!;
      im[j] = t;
    }
  }
  // Butterflies.
  for (let len = 2; len <= n; len <<= 1) {
    const ang = ((inverse ? 2 : -2) * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      const half = len >> 1;
      for (let k = 0; k < half; k++) {
        const ar = re[i + k]!;
        const ai = im[i + k]!;
        const br = re[i + k + half]! * cr - im[i + k + half]! * ci;
        const bi = re[i + k + half]! * ci + im[i + k + half]! * cr;
        re[i + k] = ar + br;
        im[i + k] = ai + bi;
        re[i + k + half] = ar - br;
        im[i + k + half] = ai - bi;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
}

/** 2-D FFT over a w×h grid (both powers of two), rows then columns. */
export function fft2d(re: Float64Array, im: Float64Array, w: number, h: number, inverse = false): void {
  const rr = new Float64Array(w);
  const ri = new Float64Array(w);
  for (let y = 0; y < h; y++) {
    const o = y * w;
    for (let x = 0; x < w; x++) {
      rr[x] = re[o + x]!;
      ri[x] = im[o + x]!;
    }
    fft1d(rr, ri, inverse);
    for (let x = 0; x < w; x++) {
      re[o + x] = rr[x]!;
      im[o + x] = ri[x]!;
    }
  }
  const cr = new Float64Array(h);
  const ci = new Float64Array(h);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      cr[y] = re[y * w + x]!;
      ci[y] = im[y * w + x]!;
    }
    fft1d(cr, ci, inverse);
    for (let y = 0; y < h; y++) {
      re[y * w + x] = cr[y]!;
      im[y * w + x] = ci[y]!;
    }
  }
}

/**
 * Linear (non-circular) convolution of an image plane with a radially
 * symmetric kernel given as a function of distance in pixels.
 *
 * The plane is padded by its edge values ("clamp") out to `kernelRadius`
 * so light from just beyond the visible area is accounted for the same way
 * the other filters do, then zero-padded to a power of two large enough that
 * the circular FFT convolution does not wrap around.
 *
 * Returns the convolution and the kernel's total weight (its integral), which
 * callers use to reason about how much light was redistributed.
 */
export function convolveRadial(
  src: Float32Array,
  width: number,
  height: number,
  kernelAt: (rPixels: number) => number,
  kernelRadius: number,
  /** "clamp": repeat edge pixels outward; "zero": nothing beyond the edge
   * (e.g. a dark room around a screen). */
  pad: "clamp" | "zero" = "clamp",
): { data: Float32Array; kernelSum: number } {
  const R = Math.ceil(kernelRadius);
  const pw = width + 2 * R;
  const ph = height + 2 * R;
  const W = nextPow2(pw + R);
  const H = nextPow2(ph + R);
  const are = new Float64Array(W * H);
  const aim = new Float64Array(W * H);
  for (let y = 0; y < ph; y++) {
    if (pad === "zero" && (y < R || y >= R + height)) continue;
    let sy = y - R;
    if (sy < 0) sy = 0;
    else if (sy >= height) sy = height - 1;
    for (let x = 0; x < pw; x++) {
      if (pad === "zero" && (x < R || x >= R + width)) continue;
      let sx = x - R;
      if (sx < 0) sx = 0;
      else if (sx >= width) sx = width - 1;
      are[y * W + x] = src[sy * width + sx]!;
    }
  }
  // Kernel centred at (0,0) with wrap-around for negative offsets.
  const kre = new Float64Array(W * H);
  const kim = new Float64Array(W * H);
  let kernelSum = 0;
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      const r = Math.hypot(dx, dy);
      if (r > kernelRadius) continue;
      const v = kernelAt(r);
      if (v === 0) continue;
      kre[((dy + H) % H) * W + ((dx + W) % W)] = v;
      kernelSum += v;
    }
  }
  fft2d(are, aim, W, H);
  fft2d(kre, kim, W, H);
  for (let i = 0; i < W * H; i++) {
    const r = are[i]! * kre[i]! - aim[i]! * kim[i]!;
    const im = are[i]! * kim[i]! + aim[i]! * kre[i]!;
    are[i] = r;
    aim[i] = im;
  }
  fft2d(are, aim, W, H, true);
  const scale = 1 / (W * H);
  const out = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      out[y * width + x] = are[(y + R) * W + (x + R)]! * scale;
    }
  }
  return { data: out, kernelSum };
}

/**
 * Reusable zero-padded radial convolver: the kernel's FFT is computed once
 * and applied to many planes of the same size (the three colour channels and
 * the normalisation plane in the straylight stage).
 */
export function makeRadialConvolver(
  width: number,
  height: number,
  kernelAt: (rPixels: number) => number,
  kernelRadius: number,
): (src: Float32Array) => Float32Array {
  const R = Math.ceil(kernelRadius);
  // Zero padding: a linear convolution of an image (size N) with a kernel of
  // half-width R needs an FFT of at least N + R samples per axis to avoid
  // wrap-around contaminating the visible area.
  const W = nextPow2(width + R + 1);
  const H = nextPow2(height + R + 1);
  const kre = new Float64Array(W * H);
  const kim = new Float64Array(W * H);
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      const r = Math.hypot(dx, dy);
      if (r > kernelRadius) continue;
      const v = kernelAt(r);
      if (v === 0) continue;
      kre[((dy + H) % H) * W + ((dx + W) % W)] = v;
    }
  }
  fft2d(kre, kim, W, H);
  return (src: Float32Array) => {
    const are = new Float64Array(W * H);
    const aim = new Float64Array(W * H);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) are[y * W + x] = src[y * width + x]!;
    fft2d(are, aim, W, H);
    for (let i = 0; i < W * H; i++) {
      const r = are[i]! * kre[i]! - aim[i]! * kim[i]!;
      aim[i] = are[i]! * kim[i]! + aim[i]! * kre[i]!;
      are[i] = r;
    }
    fft2d(are, aim, W, H, true);
    const scale = 1 / (W * H);
    const out = new Float32Array(width * height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) out[y * width + x] = are[y * W + x]! * scale;
    return out;
  };
}
