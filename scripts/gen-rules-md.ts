/** Regenerate skills/age-anything/references/rules.md from the rule source. */
import { writeFileSync } from "node:fs";
import { ALL_RULES } from "../src/audit/rules/index.ts";

export function rulesMarkdown(): string {
  const out = [
    "# age-anything rules",
    "",
    "Generated from the source (`src/audit/rules`) by `scripts/gen-rules-md.ts`. Each rule lists what it checks, why, the standards it maps to, and the research behind it.",
    "",
  ];
  for (const r of ALL_RULES) {
    out.push(`## ${r.meta.id}`, "", `**${r.meta.title.en}** / ${r.meta.title.ja} — domain: ${r.meta.domain}`, "", r.meta.rationale.en, "", r.meta.rationale.ja, "");
    if (r.meta.standards.length)
      out.push(`Standards: ${r.meta.standards.map((s) => `${s.standard} ${s.clause} ${s.standard.startsWith("JIS") ? s.title.ja : s.title.en}`).join("; ")}`, "");
    out.push(`Sources: ${r.meta.citations.join(", ")} (see SCIENCE.md)`, "");
  }
  return out.join("\n");
}

if (import.meta.main) writeFileSync(new URL("../skills/age-anything/references/rules.md", import.meta.url), rulesMarkdown());
