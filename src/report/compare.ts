/**
 * Before/after comparison of two audit results (the "fix it" half of the
 * loop): what got fixed, what is new, and how the score moved.
 */
import type { AuditResultJson } from "../audit/result.ts";
import type { Domain } from "../audit/types.ts";

export interface Comparison {
  url: { before: string; after: string };
  age: number;
  score: { before: number; after: number; delta: number };
  byDomain: Record<Domain, { before: number; after: number }>;
  /** Places (rule + element) fixed / newly broken / still broken. */
  fixed: { ruleId: string; selector: string; excerpt?: string }[];
  introduced: { ruleId: string; selector: string; excerpt?: string }[];
  remaining: number;
}

function places(r: AuditResultJson) {
  const m = new Map<string, { ruleId: string; selector: string; excerpt?: string }>();
  for (const f of r.findings) {
    const list = f.instances?.length ? f.instances : [{ selector: f.selector ?? f.id, excerpt: f.excerpt }];
    for (const i of list) m.set(`${f.ruleId}|${i.selector}`, { ruleId: f.ruleId, selector: i.selector, excerpt: i.excerpt });
  }
  return m;
}

export function compareResults(before: AuditResultJson, after: AuditResultJson): Comparison {
  const b = places(before);
  const a = places(after);
  const byDomain = {} as Comparison["byDomain"];
  for (const d of Object.keys(before.score.byDomain) as Domain[]) byDomain[d] = { before: Math.round(before.score.byDomain[d]), after: Math.round(after.score.byDomain[d]) };
  return {
    url: { before: before.url, after: after.url },
    age: after.profile.age,
    score: { before: Math.round(before.score.overall), after: Math.round(after.score.overall), delta: Math.round(after.score.overall - before.score.overall) },
    byDomain,
    fixed: [...b.entries()].filter(([k]) => !a.has(k)).map(([, v]) => v),
    introduced: [...a.entries()].filter(([k]) => !b.has(k)).map(([, v]) => v),
    remaining: [...a.keys()].filter((k) => b.has(k)).length,
  };
}

export function comparisonMarkdown(c: Comparison): string {
  const rows = (Object.keys(c.byDomain) as Domain[]).map((d) => `| ${d} | ${c.byDomain[d].before} | ${c.byDomain[d].after} |`).join("\n");
  const list = (xs: Comparison["fixed"]) =>
    xs
      .slice(0, 15)
      .map((x) => `- \`${x.ruleId}\` ${x.excerpt ? `“${x.excerpt}”` : `\`${x.selector}\``}`)
      .join("\n") + (xs.length > 15 ? `\n- …and ${xs.length - 15} more` : "");
  return `### age-anything: age ${c.age} — score ${c.score.before} → **${c.score.after}** (${c.score.delta >= 0 ? "+" : ""}${c.score.delta})

| Domain | Before | After |
|---|---|---|
${rows}

**Fixed (${c.fixed.length})**
${list(c.fixed) || "- none"}

**New problems (${c.introduced.length})**
${list(c.introduced) || "- none"}

Still open: ${c.remaining}
`;
}
