import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { bandPeak, bandResponse, buildPyramid, collapsePyramid } from "../src/sim/pyramid.ts";
import { diskBlur, gaussianBlur } from "../src/sim/filters.ts";

function randomPlane(w: number, h: number, seed: number) {
  let s = seed >>> 0 || 1;
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    d[i] = s / 2 ** 32;
  }
  return { data: d, width: w, height: h };
}

describe("Laplacian pyramid", () => {
  it("reconstructs the input exactly (property: any size, any content)", () => {
    fc.assert(
      fc.property(fc.integer({ min: 4, max: 70 }), fc.integer({ min: 4, max: 70 }), fc.integer(), (w, h, seed) => {
        const p = randomPlane(w, h, seed);
        const pyr = buildPyramid(p, 6);
        const back = collapsePyramid(pyr.bands, pyr.residual);
        let maxErr = 0;
        for (let i = 0; i < p.data.length; i++) maxErr = Math.max(maxErr, Math.abs(back.data[i]! - p.data[i]!));
        expect(maxErr).toBeLessThan(1e-5);
      }),
      { numRuns: 60 },
    );
  });

  it("band peaks are one octave apart", () => {
    for (let k = 0; k < 5; k++) {
      // every band is centred roughly one octave below the previous one
      const a = bandPeak(k).cyclesPerPixel;
      const b = bandPeak(k + 1).cyclesPerPixel;
      expect(a / b).toBeGreaterThan(1.7);
      expect(a / b).toBeLessThan(2.3);
    }
    expect(bandResponse(0, 0)).toBe(0); // band-pass: no DC
  });
});

describe("blur filters", () => {
  it("preserve mean brightness of a uniform field", () => {
    const u = { data: new Float32Array(40 * 30).fill(0.37), width: 40, height: 30 };
    for (const out of [gaussianBlur(u.data, 40, 30, 3), diskBlur(u.data, 40, 30, 5.5)]) {
      for (const v of out) expect(v).toBeCloseTo(0.37, 5);
    }
  });
  it("disk blur reduces contrast monotonically with radius (property)", () => {
    const p = randomPlane(48, 48, 7);
    const std = (a: Float32Array) => {
      const m = a.reduce((s, v) => s + v, 0) / a.length;
      return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length);
    };
    let prev = std(p.data);
    for (let r = 0.5; r <= 8; r += 0.75) {
      const s = std(diskBlur(p.data, 48, 48, r));
      expect(s).toBeLessThanOrEqual(prev + 1e-6);
      prev = s;
    }
  });
});
