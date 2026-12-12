/** PNG encode/decode via fast-png (pure JS: no native binaries, so it installs
 * identically on Windows, macOS and Linux). */
import { decode, encode } from "fast-png";
import type { RgbaImage } from "../sim/image.ts";

export function decodePng(buf: Uint8Array): RgbaImage {
  const img = decode(buf);
  const { width, height, channels, depth } = img;
  const n = width * height;
  const out = new Uint8ClampedArray(n * 4);
  const src = img.data as ArrayLike<number>;
  const shift = depth === 16 ? 8 : 0;
  for (let i = 0; i < n; i++) {
    const s = i * channels;
    if (channels >= 3) {
      out[i * 4] = src[s]! >> shift;
      out[i * 4 + 1] = src[s + 1]! >> shift;
      out[i * 4 + 2] = src[s + 2]! >> shift;
      out[i * 4 + 3] = channels === 4 ? src[s + 3]! >> shift : 255;
    } else {
      const v = src[s]! >> shift;
      out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = v;
      out[i * 4 + 3] = channels === 2 ? src[s + 1]! >> shift : 255;
    }
  }
  return { width, height, data: out };
}

export function encodePng(img: RgbaImage): Uint8Array {
  return encode({ width: img.width, height: img.height, data: new Uint8Array(img.data.buffer, img.data.byteOffset, img.data.byteLength), channels: 4, depth: 8 });
}
