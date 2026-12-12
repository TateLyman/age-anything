/**
 * Validation: the simulator, measured like a human observer, reproduces
 * published age-related contrast sensitivity (see src/validation/psychophysics.ts).
 * Thresholds below are PROOF.md claims; if a change breaks them, the claim
 * must be revisited, not the threshold quietly loosened.
 */
import { describe, expect, it } from "vitest";
import { recoveredCsf, rmseLog } from "../../src/validation/psychophysics.ts";
import { MANTIUK_BETA, OWSLEY_1983, setNeuralLossBeta, FITTED_BETA } from "../../src/science/vision.ts";

const freqs = [0.5, 1, 2, 4, 8, 16];
const base = (age: number) => ({ age, viewingDistanceCm: 300, displayWhiteCdM2: 206, screenDiameterDeg: 10, correction: "progressive" as const, ambientLux: 0 });

describe("CSF validation (Owsley, Sekuler & Siemsen 1983)", () => {
  it("young (20s) curve is reproduced within 0.05 log", () => {
    const r = recoveredCsf(freqs, base(25));
    expect(rmseLog(r, OWSLEY_1983["20s"]!.cs)).toBeLessThan(0.05);
  }, 60_000);

  it("held-out 80s group: RMSE < 0.18 log, and better than the published neural-loss slope", () => {
    setNeuralLossBeta(MANTIUK_BETA);
    const published = rmseLog(recoveredCsf(freqs, base(85)), OWSLEY_1983["80s"]!.cs);
    setNeuralLossBeta(FITTED_BETA);
    const fitted = rmseLog(recoveredCsf(freqs, base(85)), OWSLEY_1983["80s"]!.cs);
    expect(fitted).toBeLessThan(0.18);
    expect(fitted).toBeLessThan(published);
  }, 120_000);

  it("independent check, Yan et al. 2017 (age ~68): loss at 16 cpd is 0.37–0.43 log ± 0.15", () => {
    const young = recoveredCsf([16], base(25))[0]!.sensitivity;
    const old = recoveredCsf([16], base(68))[0]!.sensitivity;
    const loss = Math.log10(young / old);
    expect(loss).toBeGreaterThan(0.37 - 0.15);
    expect(loss).toBeLessThan(0.43 + 0.15);
  }, 60_000);
});
