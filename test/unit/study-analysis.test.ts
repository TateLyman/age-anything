// Tests the study analysis on a hand-written SYNTHETIC fixture (not study data).
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { analyse, auc, loadData, parseCsv } from "../../research-kit/analysis/analyze.ts";

const data = loadData(fileURLToPath(new URL("../fixtures/study-synthetic", import.meta.url)));

describe("study analysis (synthetic fixture)", () => {
  it("parses quoted CSV", () => {
    expect(parseCsv('a,b\n"x, ""y""",2\r\n')).toEqual([{ a: 'x, "y"', b: "2" }]);
  });
  it("computes precision and recall by hand-checked values", () => {
    const r = analyse(data, { boot: 200, seed: 1 });
    expect(r.predictors.sim!.precision).toBeCloseTo(0.5);
    expect(r.predictors.sim!.recall).toBeCloseTo(2 / 3);
    // axe flagged A/e1 as motor but people had a vision problem there: no match.
    expect(r.predictors.axe!.precision).toBeCloseTo(0.5);
    expect(r.predictors.axe!.recall).toBeCloseTo(1 / 3);
    const [lo, hi] = r.predictors.sim!.recallCI;
    expect(lo).toBeLessThanOrEqual(hi);
  });
  it("respects the ≥2 participants sensitivity setting", () => {
    const r = analyse(data, { boot: 50, minParticipants: 2 });
    expect(r.predictors.sim!.recall).toBeCloseTo(1);
    expect(r.predictors.sim!.precision).toBeCloseTo(0.25);
  });
  it("AUC", () => {
    expect(auc([90, 50, 40, 60], [true, true, false, false])).toBeCloseTo(0.75);
    expect(analyse(data, { boot: 50 }).taskSuccess.auc).toBeCloseTo(0.75);
  });
  it("is reproducible with a seed", () => {
    expect(analyse(data, { boot: 300, seed: 9 })).toEqual(analyse(data, { boot: 300, seed: 9 }));
  });
});
