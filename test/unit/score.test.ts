import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { DOMAIN_WEIGHTS, score } from "../../src/audit/score.ts";
import type { Domain, Finding, Severity } from "../../src/audit/types.ts";
import { tierFor, worstSeverity } from "../../src/report/badge.ts";

const finding = (severity: Severity, domain: Domain = "vision", count = 1): Finding => ({
  id: "x",
  ruleId: "x",
  domain,
  severity,
  title: { en: "", ja: "" },
  description: { en: "", ja: "" },
  fix: { en: "", ja: "" },
  measurements: [],
  standards: [],
  citations: [],
  count,
  confidence: 1,
});

describe("untested domains (DECISIONS.md D-18)", () => {
  it("are listed, kept at 100, and left out of the overall mean", () => {
    const f = [finding("critical", "vision")];
    const all = score(f);
    const noHearing = score(f, { tested: { hearing: false } });
    expect(all.notTested).toEqual([]);
    expect(noHearing.notTested).toEqual(["hearing"]);
    expect(noHearing.byDomain.hearing).toBe(100);
    const v = 100 * Math.exp(-10 / 25);
    const w = DOMAIN_WEIGHTS;
    expect(all.overall).toBeCloseTo(w.vision * v + (1 - w.vision) * 100);
    expect(noHearing.overall).toBeCloseTo((w.vision * v + (w.motor + w.cognition) * 100) / (w.vision + w.motor + w.cognition));
    // A page with no audio or video does not earn hearing points.
    expect(noHearing.overall).toBeLessThan(all.overall);
  });
  it("a domain with a finding always counts as tested", () => {
    expect(score([finding("minor", "hearing")], { tested: { hearing: false } }).notTested).toEqual([]);
  });
  it("nothing tested at all gives 100 with every domain listed", () => {
    const s = score([], { tested: { vision: false, motor: false, cognition: false, hearing: false } });
    expect(s.overall).toBe(100);
    expect(s.notTested).toHaveLength(4);
  });
  it("with the tested set fixed, adding a finding in a tested domain never raises the score", () => {
    const sev = fc.constantFrom<Severity>("critical", "serious", "moderate", "minor");
    const dom = fc.constantFrom<Domain>("vision", "motor", "cognition");
    const f = fc.tuple(sev, dom, fc.integer({ min: 1, max: 200 })).map(([s, d, c]) => finding(s, d, c));
    const tested = { hearing: false };
    fc.assert(fc.property(fc.array(f, { maxLength: 20 }), f, (list, extra) => score([...list, extra], { tested }).overall <= score(list, { tested }).overall + 1e-9));
  });
});

describe("tier capped by worst severity (DECISIONS.md D-19)", () => {
  it("uses the score alone when nothing serious was found", () => {
    expect(tierFor(90).label).toBe("Age-Ready");
    expect(tierFor(90, "moderate").label).toBe("Age-Ready");
    expect(tierFor(72).label).toBe("Mostly ready");
    expect(tierFor(10).label).toBe("Not ready");
  });
  it("a critical finding caps the tier at Needs work; a serious one at Mostly ready", () => {
    expect(tierFor(87, "critical").label).toBe("Needs work");
    expect(tierFor(87, "serious").label).toBe("Mostly ready");
    expect(tierFor(75, "critical").label).toBe("Needs work");
  });
  it("never raises a tier", () => {
    expect(tierFor(30, "critical").label).toBe("Not ready");
    expect(tierFor(60, "serious").label).toBe("Needs work");
  });
  it("has Japanese names", () => {
    expect(tierFor(87, "critical").name.ja).toBe("改善が必要");
  });
  it("finds the worst severity", () => {
    expect(worstSeverity([])).toBeUndefined();
    expect(worstSeverity([finding("minor"), finding("serious"), finding("moderate")])).toBe("serious");
  });
});
