/** Validation of individual models against published values (PROOF.md). */
import { describe, expect, it } from "vitest";
import { criticalPrintSizeLogMAR, hickMs, maxReadingWpm } from "../../src/science/cognition.ts";
import { WAVELENGTHS } from "../../src/science/data/spectral.ts";
import { hitProbability, touchLapse, touchSigmaMm } from "../../src/science/motor.ts";
import { blurDiskArcmin, cctThreshold, circleAreaDeg2, defocusD, lensDensity, lensRgbMatrix, pupilDiameterMm, straylightPsf } from "../../src/science/vision.ts";

const at400 = WAVELENGTHS.indexOf(400);

describe("Pupil (Watson & Yellott 2012)", () => {
  it("40 y, 28° field, 100 cd/m² → 3.34 mm (Strasburger et al. 2018 check value)", () => {
    expect(pupilDiameterMm(100, circleAreaDeg2(28), 40)).toBeCloseTo(3.34, 2);
  });
  it("pupil shrinks with age and with luminance (property)", () => {
    for (let age = 20; age <= 90; age += 10) {
      expect(pupilDiameterMm(100, 700, age + 10)).toBeLessThan(pupilDiameterMm(100, 700, age));
      expect(pupilDiameterMm(200, 700, age)).toBeLessThan(pupilDiameterMm(100, 700, age));
    }
  });
});

describe("Lens density (Pokorny, Smith & Lutze 1987)", () => {
  it("400 nm density 1.600 at 32 y and 1.936 at 60 y", () => {
    expect(lensDensity(at400, 32)).toBeCloseTo(1.6, 3);
    expect(lensDensity(at400, 60)).toBeCloseTo(1.936, 3);
  });
  it("400 nm slope: +0.12 per decade 20–60 y, +0.40 per decade above 60 y (abstract)", () => {
    expect(lensDensity(at400, 50) - lensDensity(at400, 40)).toBeCloseTo(0.12, 3);
    expect(lensDensity(at400, 75) - lensDensity(at400, 65)).toBeCloseTo(0.4, 2);
  });
  it("adapted lens matrix keeps white white", () => {
    const m = lensRgbMatrix(85).matrix;
    for (let r = 0; r < 3; r++) expect(m[r * 3]! + m[r * 3 + 1]! + m[r * 3 + 2]!).toBeCloseTo(1, 6);
  });
  it("S-cone attenuation of white at 65 y ≈ 0.49 (research/vision.md derived table)", () => {
    expect(lensRgbMatrix(65).whiteAttenuation[2]).toBeCloseTo(0.496, 1);
  });
});

describe("Straylight (CIE 146:2002) vs clinical age norm log(s) = log10(7(1+(A/65)^4))", () => {
  for (const age of [25, 45, 65, 75, 85]) {
    it(`age ${age}: log s at 7° within 0.06 of the C-Quant norm`, () => {
      const model = Math.log10(49 * straylightPsf(7, age));
      const norm = Math.log10(7 * (1 + (age / 65) ** 4));
      expect(Math.abs(model - norm)).toBeLessThan(0.06);
    });
  }
});

describe("Defocus (Strasburger et al. 2018 blur-disk)", () => {
  it("75 y without readers at 60 cm: ≈ 12 arcmin with a 2.89 mm pupil (research table)", () => {
    const d = defocusD(75, 0.6, { correction: "none" });
    expect(blurDiskArcmin(2.89, d)).toBeGreaterThan(11);
    expect(blurDiskArcmin(2.89, d)).toBeLessThan(13);
  });
  it("readers make a phone at 35 cm sharp", () => {
    expect(defocusD(75, 0.35, { correction: "readers" })).toBe(0);
  });
});

describe("Colour discrimination (Shinomori et al. 2016)", () => {
  it("tritan vector length 119.7 at 67.7 y and 243.0 at 80 y", () => {
    expect(cctThreshold("tritan", 67.7)).toBeCloseTo(119.7, 0);
    expect(cctThreshold("tritan", 80)).toBeCloseTo(243.0, 0);
  });
});

describe("Touch model (fit to Kobayashi et al. 2011)", () => {
  const obs: [number, number][] = [
    [4.7, 0.39],
    [7.8, 0.065],
    [10.9, 0.056],
  ];
  it("reproduces observed miss rates within 4 percentage points at 70 y", () => {
    for (const [mm, miss] of obs) {
      const p = 1 - hitProbability(mm, mm, touchSigmaMm(70), touchLapse(70));
      expect(Math.abs(p - miss)).toBeLessThan(0.04);
    }
  });
  it("miss rate falls monotonically with target size (property)", () => {
    let prev = 1;
    for (let mm = 2; mm < 30; mm += 0.5) {
      const p = 1 - hitProbability(mm, mm, touchSigmaMm(85), touchLapse(85));
      expect(p).toBeLessThanOrEqual(prev);
      prev = p;
    }
  });
});

describe("Reading (Calabrèse et al. 2016) and choice RT (Sleimen-Malkoun et al. 2013)", () => {
  it("critical print size anchors", () => {
    expect(criticalPrintSizeLogMAR(20)).toBeCloseTo(0.08, 3);
    expect(criticalPrintSizeLogMAR(68)).toBeCloseTo(0.21, 3);
    expect(criticalPrintSizeLogMAR(81)).toBeCloseTo(0.34, 3);
    expect(maxReadingWpm(81)).toBeCloseTo(175, 3);
  });
  it("Hick–Hyman: old 396.5 + 134.9·log2 N", () => {
    expect(hickMs(16, 78)).toBeCloseTo(396.5 + 134.9 * 4, 3);
    expect(hickMs(16, 30)).toBeCloseTo(316.7 + 76.9 * 4, 3);
  });
});
