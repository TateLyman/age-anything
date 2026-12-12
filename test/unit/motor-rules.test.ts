import { describe, expect, it } from "vitest";
import { evaluate } from "../../src/audit/audit.ts";
import { profileFor } from "../../src/audit/profiles.ts";
import type { PageFacts } from "../../src/capture/facts.ts";
import { DEVICES } from "../../src/science/devices.ts";
import { button, emptyFacts } from "../helpers.ts";

const run = (facts: PageFacts, device = DEVICES.phone!, age = 80) => evaluate(facts, device, profileFor(age), { coveredHeightCss: 0 });

describe("touch target rules", () => {
  it("flags a tiny button and not a large one", () => {
    const f = emptyFacts();
    f.targets = [button(1, 10, 10, 20, 20), button(2, 10, 300, 72, 72)];
    const out = run(f).filter((x) => x.ruleId === "target-miss-rate");
    expect(out.length).toBe(1);
    expect(out[0]!.selector).toBe("#b1");
  });
  it("predicted misses grow with age for the same button", () => {
    const f = emptyFacts();
    f.targets = [button(1, 10, 10, 36, 36)];
    const miss = (age: number) => {
      const x = run(f, DEVICES.phone!, age).find((r) => r.ruleId === "target-miss-rate");
      return x ? x.measurements[0]!.value : 0;
    };
    expect(miss(85)).toBeGreaterThanOrEqual(miss(65));
  });
  it("flags crowded neighbours but not well-spaced ones", () => {
    const f = emptyFacts();
    f.targets = [button(1, 10, 10, 30, 30), button(2, 42, 10, 30, 30)];
    expect(run(f).some((x) => x.ruleId === "target-crowding")).toBe(true);
    f.targets = [button(1, 10, 10, 60, 60), button(2, 110, 10, 60, 60)];
    expect(run(f).some((x) => x.ruleId === "target-crowding")).toBe(false);
  });
  it("mouse: uses the 24 px WCAG minimum, not a touch miss model", () => {
    const f = emptyFacts();
    f.targets = [button(1, 10, 10, 30, 30), button(2, 100, 10, 14, 14)];
    const out = run(f, DEVICES.desktop!).filter((x) => x.ruleId === "target-miss-rate");
    expect(out.map((x) => x.selector)).toEqual(["#b2"]);
    expect(out[0]!.severity).toBe("serious");
  });
  it("zoom blocking is detected", () => {
    const f = emptyFacts();
    f.viewportMeta = "width=device-width, maximum-scale=1, user-scalable=no";
    expect(run(f).some((x) => x.ruleId === "zoom-blocked")).toBe(true);
  });
});
