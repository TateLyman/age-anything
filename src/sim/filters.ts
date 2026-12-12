/**
 * Spatial filters on single float planes: Gaussian blur, disk ("pillbox")
 * blur, and integer down/up-sampling.
 *
 * All filters treat pixels beyond the border as copies of the nearest edge
 * pixel ("clamp to edge"). That is what a browser page looks like beyond its
 * edge more often than black would be, and it avoids dark halos at borders.
 */

/** 1-D normalised Gaussian kernel with standard deviation `sigma` (pixels),
 * truncated at ±3σ, where the Gaussian has fallen to 1.1% of its peak. */
export function gaussianKernel(sigma: number): Float32Array {
  if (sigma <= 0) return Float32Array.of(1);
  const radius = Math.max(1, Math.ceil(sigma * 3));
  const k = new Float32Array(radius * 2 + 1);
  let sum = 0;
  for (let i = -radius; i <= radius; i++) {
    const v = Math.exp(-(i * i) / (2 * sigma * sigma));
    k[i + radius] = v;
    sum += v;
  }
  for (let i = 0; i < k.length; i++) k[i]! /= sum;
  return k;
}

/** Convolve rows then columns with the same symmetric 1-D kernel. Because a
 * 2-D Gaussian factorises into g(x)·g(y), two 1-D passes give the exact 2-D
 * result at a cost of 2·(2r+1) multiplies per pixel instead of (2r+1)². */
export function separableConvolve(
  src: Float32Array,
  width: number,
  height: number,
  kernel: Float32Array,
): Float32Array {
  const radius = (kernel.length - 1) >> 1;
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  // Horizontal pass.
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        let xx = x + k;
        if (xx < 0) xx = 0;
        else if (xx >= width) xx = width - 1;
        acc += src[row + xx]! * kernel[k + radius]!;
      }
      tmp[row + x] = acc;
    }
  }
  // Vertical pass.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        let yy = y + k;
        if (yy < 0) yy = 0;
        else if (yy >= height) yy = height - 1;
        acc += tmp[yy * width + x]! * kernel[k + radius]!;
      }
      out[y * width + x] = acc;
    }
  }
  return out;
}

export function gaussianBlur(
  src: Float32Array,
  width: number,
  height: number,
  sigma: number,
): Float32Array {
  if (sigma < 0.05) return src.slice();
  return separableConvolve(src, width, height, gaussianKernel(sigma));
}

/**
 * Uniform disk ("pillbox") blur of the given radius in pixels.
 *
 * WHY A DISK? In geometric optics an out-of-focus point of light spreads into
 * a circle whose angular diameter is (pupil diameter × defocus in dioptres).
 * Every point inside the circle receives the same light, so the point-spread
 * function is a flat disk, not a Gaussian. A disk blur has a distinctive
 * look: thin strokes can even reverse contrast ("spurious resolution"), which
 * a Gaussian never produces. Real eyes soften the disk edge (diffraction and
 * aberrations), so callers usually follow this with a small Gaussian.
 *
 * Implementation: a disk is a stack of horizontal line segments. For each
 * row offset dy the segment half-width is sqrt(r² − dy²). With a prefix sum
 * per row, each segment sum costs O(1), so the whole blur costs O(N·(2r+1)).
 * Sub-pixel radii are handled by blending the two nearest integer-width
 * segments, so the blur grows smoothly as defocus grows (important for
 * property tests that check monotonicity).
 */
export function diskBlur(
  src: Float32Array,
  width: number,
  height: number,
  radius: number,
): Float32Array {
  if (radius < 0.5) return src.slice();
  // Prefix sums of each row with clamped edges: P[y][x+pad] = sum of
  // clamped samples up to (x - pad).
  const pad = Math.ceil(radius) + 1;
  const pw = width + 2 * pad + 1;
  const prefix = new Float64Array(height * pw);
  for (let y = 0; y < height; y++) {
    const base = y * pw;
    let acc = 0;
    prefix[base] = 0;
    for (let i = 0; i < pw - 1; i++) {
      let x = i - pad;
      if (x < 0) x = 0;
      else if (x >= width) x = width - 1;
      acc += src[y * width + x]!;
      prefix[base + i + 1] = acc;
    }
  }
  // Precompute per-row-offset segment half-widths (fractional).
  const ri = Math.ceil(radius);
  const halfW: number[] = [];
  let totalWeight = 0;
  for (let dy = -ri; dy <= ri; dy++) {
    const h2 = radius * radius - dy * dy;
    const hw = h2 > 0 ? Math.sqrt(h2) : -1;
    halfW.push(hw);
    if (hw >= 0) totalWeight += 2 * hw + 1;
  }
  const out = new Float32Array(src.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let acc = 0;
      for (let j = 0; j < halfW.length; j++) {
        const hw = halfW[j]!;
        if (hw < 0) continue;
        let yy = y + j - ri;
        if (yy < 0) yy = 0;
        else if (yy >= height) yy = height - 1;
        const base = yy * pw;
        // Integer part of the segment plus a fractional contribution of the
        // two pixels just outside it.
        const h = Math.floor(hw);
        const frac = hw - h;
        const c = x + pad; // index of pixel x in padded coordinates
        const lo = c - h;
        const hi = c + h;
        let seg = prefix[base + hi + 1]! - prefix[base + lo]!;
        if (frac > 0) {
          seg += frac * (prefix[base + lo]! - prefix[base + lo - 1]!);
          seg += frac * (prefix[base + hi + 2]! - prefix[base + hi + 1]!);
        }
        acc += seg;
      }
      out[y * width + x] = acc / totalWeight;
    }
  }
  return out;
}

/** Average-pool by an integer factor (box down-sampling). Output size is
 * ceil(width/f) × ceil(height/f); partial edge blocks average what exists. */
export function downsample(
  src: Float32Array,
  width: number,
  height: number,
  f: number,
): { data: Float32Array; width: number; height: number } {
  const w = Math.ceil(width / f);
  const h = Math.ceil(height / f);
  const out = new Float32Array(w * h);
  const cnt = new Float32Array(w * h);
  for (let y = 0; y < height; y++) {
    const oy = ((y / f) | 0) * w;
    for (let x = 0; x < width; x++) {
      const o = oy + ((x / f) | 0);
      out[o]! += src[y * width + x]!;
      cnt[o]! += 1;
    }
  }
  for (let i = 0; i < out.length; i++) out[i]! /= cnt[i]!;
  return { data: out, width: w, height: h };
}

/** Bilinear up-sampling of a plane produced by {@link downsample} back to the
 * original grid. Sample centres are aligned (pixel x of the small image covers
 * big-image pixels [x·f, x·f+f) whose centre is x·f + (f−1)/2). */
export function upsample(
  src: Float32Array,
  sw: number,
  sh: number,
  f: number,
  width: number,
  height: number,
): Float32Array {
  const out = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    let sy = (y - (f - 1) / 2) / f;
    if (sy < 0) sy = 0;
    if (sy > sh - 1) sy = sh - 1;
    const y0 = Math.floor(sy);
    const y1 = Math.min(sh - 1, y0 + 1);
    const ty = sy - y0;
    for (let x = 0; x < width; x++) {
      let sx = (x - (f - 1) / 2) / f;
      if (sx < 0) sx = 0;
      if (sx > sw - 1) sx = sw - 1;
      const x0 = Math.floor(sx);
      const x1 = Math.min(sw - 1, x0 + 1);
      const tx = sx - x0;
      const a = src[y0 * sw + x0]! * (1 - tx) + src[y0 * sw + x1]! * tx;
      const b = src[y1 * sw + x0]! * (1 - tx) + src[y1 * sw + x1]! * tx;
      out[y * width + x] = a * (1 - ty) + b * ty;
    }
  }
  return out;
}
