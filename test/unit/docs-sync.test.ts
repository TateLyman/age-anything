import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rulesMarkdown } from "../../scripts/gen-rules-md.ts";

describe("generated docs are up to date", () => {
  it("skills/age-anything/references/rules.md matches the rule source (run scripts/gen-rules-md.ts)", () => {
    expect(readFileSync(new URL("../../skills/age-anything/references/rules.md", import.meta.url), "utf8")).toBe(rulesMarkdown());
  });
  it("SKILL.md uses only the six portable frontmatter fields and its name matches the folder", () => {
    const s = readFileSync(new URL("../../skills/age-anything/SKILL.md", import.meta.url), "utf8");
    const fm = s.split("---")[1]!;
    const keys = fm
      .split("\n")
      .filter((l) => /^[a-z-]+:/.test(l))
      .map((l) => l.split(":")[0]);
    for (const k of keys) expect(["name", "description", "license", "compatibility", "metadata", "allowed-tools"]).toContain(k);
    expect(fm).toMatch(/^name: age-anything$/m);
    const desc = /^description: (.*)$/m.exec(fm)![1]!;
    expect(desc.length).toBeLessThanOrEqual(1024);
  });
});
