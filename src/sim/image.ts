/**
 * Image containers and colour-space conversions used by the simulator.
 *
 * WHY LINEAR LIGHT?
 * A screenshot stores sRGB values: numbers that are "gamma encoded" so that
 * 8 bits are spent where human eyes are most sensitive. But physics (blur,
 * light scattering inside the eye, filtering by a yellowed lens) acts on the
 * *amount of light*, which is linear. Averaging two sRGB values is NOT the
 * same as averaging two amounts of light. So every optical stage in this
 * simulator works on linear-light floats, and we only convert back to sRGB
 * at the very end. (IEC 61966-2-1 defines the sRGB transfer function used
 * below.)
 */

/** A planar, linear-light, floating-point RGB image. Values are relative
 * luminance-like units where display white = 1.0. Planar (three separate
 * arrays) because almost every operation is per-channel. */
export interface LinearImage {
  width: number;
  height: number;
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
}

/** An 8-bit RGBA image in sRGB encoding, exactly as a PNG decoder gives it. */
export interface RgbaImage {
  width: number;
  height: number;
  /** length = width * height * 4, order R,G,B,A */
  data: Uint8Array | Uint8ClampedArray;
}

/** sRGB (0..1) -> linear (0..1). IEC 61966-2-1 piecewise transfer function. */
export function srgbToLinear(v: number): number {
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

/** linear (0..1) -> sRGB (0..1). Inverse of {@link srgbToLinear}. */
export function linearToSrgb(v: number): number {
  if (v <= 0) return 0;
  if (v >= 1) return 1;
  return v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
}

/** Precomputed table: 8-bit sRGB code -> linear float. 256 entries is cheaper
 * than calling pow() 12 million times for a 4-megapixel screenshot. */
const SRGB8_TO_LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i++) SRGB8_TO_LINEAR[i] = srgbToLinear(i / 255);

/** Fine-grained inverse table: linear float -> 8-bit sRGB code. 4096 bins in
 * linear space are not enough near black (where sRGB is steep), so we index
 * the table by sqrt(linear), which spreads bins where they are needed. */
const LUT_SIZE = 16384;
const LINEAR_TO_SRGB8 = new Uint8Array(LUT_SIZE + 1);
for (let i = 0; i <= LUT_SIZE; i++) {
  const s = i / LUT_SIZE;
  LINEAR_TO_SRGB8[i] = Math.round(linearToSrgb(s * s) * 255);
}

export function linearToSrgb8(v: number): number {
  if (!(v > 0)) return 0; // also catches NaN
  if (v >= 1) return 255;
  return LINEAR_TO_SRGB8[Math.round(Math.sqrt(v) * LUT_SIZE)]!;
}

export function srgb8ToLinear(code: number): number {
  return SRGB8_TO_LINEAR[code & 255]!;
}

/** Decode an 8-bit sRGB RGBA buffer into planar linear floats. Alpha is
 * composited over white because browsers screenshot opaque pages anyway and
 * a transparent PNG upload is almost always "on a white page". */
export function toLinear(img: RgbaImage): LinearImage {
  const n = img.width * img.height;
  const r = new Float32Array(n);
  const g = new Float32Array(n);
  const b = new Float32Array(n);
  const d = img.data;
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const a = d[j + 3]! / 255;
    r[i] = SRGB8_TO_LINEAR[d[j]!]! * a + (1 - a);
    g[i] = SRGB8_TO_LINEAR[d[j + 1]!]! * a + (1 - a);
    b[i] = SRGB8_TO_LINEAR[d[j + 2]!]! * a + (1 - a);
  }
  return { width: img.width, height: img.height, r, g, b };
}

/** Encode planar linear floats back to an opaque 8-bit sRGB RGBA buffer. */
export function toRgba(img: LinearImage): RgbaImage {
  const n = img.width * img.height;
  const data = new Uint8ClampedArray(n * 4);
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    data[j] = linearToSrgb8(img.r[i]!);
    data[j + 1] = linearToSrgb8(img.g[i]!);
    data[j + 2] = linearToSrgb8(img.b[i]!);
    data[j + 3] = 255;
  }
  return { width: img.width, height: img.height, data };
}

export function cloneLinear(img: LinearImage): LinearImage {
  return {
    width: img.width,
    height: img.height,
    r: img.r.slice(),
    g: img.g.slice(),
    b: img.b.slice(),
  };
}

export function createLinear(width: number, height: number, fill = 0): LinearImage {
  const n = width * height;
  const mk = () => {
    const a = new Float32Array(n);
    if (fill !== 0) a.fill(fill);
    return a;
  };
  return { width, height, r: mk(), g: mk(), b: mk() };
}

/** Rec. 709 / sRGB luminance weights (IEC 61966-2-1 primaries, D65 white).
 * Y = 0.2126 R + 0.7152 G + 0.0722 B in linear light. */
export const LUMA_R = 0.2126;
export const LUMA_G = 0.7152;
export const LUMA_B = 0.0722;

export function luminance(r: number, g: number, b: number): number {
  return LUMA_R * r + LUMA_G * g + LUMA_B * b;
}

/** Relative luminance plane of an image. */
export function luminancePlane(img: LinearImage): Float32Array {
  const n = img.width * img.height;
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) y[i] = luminance(img.r[i]!, img.g[i]!, img.b[i]!);
  return y;
}

/** Crop a rectangle (clamped to the image) out of a linear image. */
export function cropLinear(
  img: LinearImage,
  x: number,
  y: number,
  w: number,
  h: number,
): LinearImage {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(img.width, Math.ceil(x + w));
  const y1 = Math.min(img.height, Math.ceil(y + h));
  const cw = Math.max(0, x1 - x0);
  const ch = Math.max(0, y1 - y0);
  const out = createLinear(cw, ch);
  for (let row = 0; row < ch; row++) {
    const src = (y0 + row) * img.width + x0;
    const dst = row * cw;
    out.r.set(img.r.subarray(src, src + cw), dst);
    out.g.set(img.g.subarray(src, src + cw), dst);
    out.b.set(img.b.subarray(src, src + cw), dst);
  }
  return out;
}

export function cropRgba(img: RgbaImage, x: number, y: number, w: number, h: number): RgbaImage {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(img.width, Math.ceil(x + w));
  const y1 = Math.min(img.height, Math.ceil(y + h));
  const cw = Math.max(0, x1 - x0);
  const ch = Math.max(0, y1 - y0);
  const data = new Uint8ClampedArray(cw * ch * 4);
  for (let row = 0; row < ch; row++) {
    const src = ((y0 + row) * img.width + x0) * 4;
    data.set(img.data.subarray(src, src + cw * 4), row * cw * 4);
  }
  return { width: cw, height: ch, data };
}
