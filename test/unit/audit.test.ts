import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parseAges, profileFor } from "../../src/audit/profiles.ts";
import { ALL_RULES } from "../../src/audit/rules/index.ts";
import { michelsonAtEye } from "../../src/audit/rules/vision.ts";
import { score } from "../../src/audit/score.ts";
import type { Finding, Severity } from "../../src/audit/types.ts";
import { resolveTarget } from "../../src/cli.ts";
import { CITATIONS } from "../../src/science/citations.ts";

const finding = (severity: Severity, count = 1, domain: Finding["domain"] = "vision"): Finding => ({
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

describe("score", () => {
  it("is 100 with no findings", () => {
    expect(score([]).overall).toBeCloseTo(100);
  });
  it("matches the documented anchor values", () => {
    expect(score([finding("critical")]).byDomain.vision).toBeCloseTo(100 * Math.exp(-10 / 25));
    expect(Math.round(score([finding("critical")]).byDomain.vision)).toBe(67);
    expect(Math.round(score([finding("serious")]).byDomain.vision)).toBe(82);
  });
  it("is bounded and monotone: adding a finding never raises the score", () => {
    const sev = fc.constantFrom<Severity>("critical", "serious", "moderate", "minor");
    const dom = fc.constantFrom<Finding["domain"]>("vision", "motor", "cognition", "hearing");
    const f = fc.tuple(sev, fc.integer({ min: 1, max: 500 }), dom).map(([s, c, d]) => finding(s, c, d));
    fc.assert(
      fc.property(fc.array(f, { maxLength: 30 }), f, (list, extra) => {
        const a = score(list).overall;
        const b = score([...list, extra]).overall;
        return a >= 0 && a <= 100 && b <= a + 1e-9;
      }),
    );
  });
});

describe("profiles", () => {
  it("parses ages", () => {
    expect(parseAges("80")).toEqual([80]);
    expect(parseAges("65,75,85")).toEqual([65, 75, 85]);
    expect(parseAges("bands")).toEqual([65, 75, 85]);
    expect(() => parseAges("abc")).toThrow();
  });
  it("young people get no reading glasses", () => {
    expect(profileFor(30).correction).toBe("none");
    expect(profileFor(70).correction).toBe("readers");
  });
});

describe("resolveTarget", () => {
  it("understands URLs, dev servers and bare domains", () => {
    expect(resolveTarget("https://a.example/x")).toEqual({ kind: "url", url: "https://a.example/x" });
    expect(resolveTarget("localhost:3000")).toEqual({ kind: "url", url: "http://localhost:3000" });
    expect(resolveTarget(":5173")).toEqual({ kind: "url", url: "http://localhost:5173" });
    expect(resolveTarget("example.com/path")).toEqual({ kind: "url", url: "https://example.com/path" });
    expect(resolveTarget("package.json").kind).toBe("url");
  });
  it("rejects nonsense", () => {
    expect(() => resolveTarget("not a thing")).toThrow();
  });
});

describe("contrast at the eye", () => {
  const black = { r: 0, g: 0, b: 0 };
  const white = { r: 255, g: 255, b: 255 };
  const blue = { r: 0, g: 0, b: 255 };
  it("black on white stays near 1 at age 25 without glare", () => {
    expect(michelsonAtEye(black, white, 25, 0)).toBeCloseTo(1, 3);
  });
  it("screen reflections reduce contrast", () => {
    expect(michelsonAtEye(black, white, 25, 0.1)).toBeLessThan(0.92);
  });
  it("the ageing lens darkens blue relative to white and washes out yellow on white", () => {
    const yellow = { r: 255, g: 255, b: 0 };
    expect(michelsonAtEye(blue, white, 80, 0)).toBeGreaterThan(michelsonAtEye(blue, white, 25, 0));
    expect(michelsonAtEye(yellow, white, 80, 0)).toBeLessThan(michelsonAtEye(yellow, white, 25, 0));
  });
});

describe("rules", () => {
  it("every rule cites only registered sources, in both languages", () => {
    for (const r of ALL_RULES) {
      for (const k of r.meta.citations) expect(CITATIONS[k], `${r.meta.id} cites ${k}`).toBeDefined();
      expect(r.meta.title.en.length).toBeGreaterThan(0);
      expect(r.meta.title.ja.length).toBeGreaterThan(0);
      expect(r.meta.rationale.ja.length).toBeGreaterThan(0);
    }
  });
  it("rule ids are unique", () => {
    const ids = ALL_RULES.map((r) => r.meta.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("publicUrl (privacy: shared reports never show home folders)", () => {
  it("keeps web URLs, shortens local files", async () => {
    const { publicUrl } = await import("../../src/audit/audit.ts");
    const { pathToFileURL } = await import("node:url");
    const { join } = await import("node:path");
    const { tmpdir } = await import("node:os");
    expect(publicUrl("https://example.com/a")).toBe("https://example.com/a");
    expect(publicUrl(pathToFileURL(join(process.cwd(), "bench", "x.html")).href)).toBe("bench/x.html");
    expect(publicUrl(pathToFileURL(join(tmpdir(), "secret-user", "page.html")).href)).toBe("page.html");
  });
});
