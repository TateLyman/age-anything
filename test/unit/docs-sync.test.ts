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

describe("supply chain (research/reviews/security.md #9)", () => {
  it("action.yml runs the same npm version as package.json by default", async () => {
    const { readFileSync } = await import("node:fs");
    const action = readFileSync(new URL("../../action.yml", import.meta.url), "utf8");
    const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as { version: string };
    expect(/version:[\s\S]*?default: "([^"]+)"/.exec(action)?.[1]).toBe(pkg.version);
  });
  it("the Claude Code plugin pins the npm version", async () => {
    const { readFileSync } = await import("node:fs");
    const plugin = readFileSync(new URL("../../.claude-plugin/plugin.json", import.meta.url), "utf8");
    const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as { version: string };
    expect(plugin).toContain(`age-anything@${pkg.version}`);
  });
});
