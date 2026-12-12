/**
 * SARIF 2.1.0 output so findings show up in GitHub code scanning, VS Code's
 * SARIF viewer, and any other static-analysis dashboard.
 *
 * A web page has no "source file", so each result's location is the page URL
 * as an artifact plus a logical location (the CSS selector). When the run
 * was mapped back to source files (agent mode), physical locations are used.
 */

import type { AuditResult } from "../audit/audit.ts";
import type { Finding, RuleMeta, Severity } from "../audit/types.ts";
import { VERSION } from "../version.ts";

const LEVEL: Record<Severity, "error" | "warning" | "note"> = {
  critical: "error",
  serious: "error",
  moderate: "warning",
  minor: "note",
};

export function toSarif(results: AuditResult[], rules: RuleMeta[]): object {
  const usedRuleIds = new Set(results.flatMap((r) => r.findings.map((f) => f.ruleId)));
  const ruleList = rules.filter((r) => usedRuleIds.has(r.id));
  const ruleIndex = new Map(ruleList.map((r, i) => [r.id, i]));
  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "age-anything",
            version: VERSION,
            informationUri: "https://github.com/TateLyman/age-anything",
            rules: ruleList.map((r) => ({
              id: r.id,
              name: r.id.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase()),
              shortDescription: { text: r.title.en },
              fullDescription: { text: r.rationale.en },
              helpUri: `https://github.com/TateLyman/age-anything/blob/main/docs/rules.md#${r.id}`,
              help: {
                text: `${r.rationale.en}\n\nStandards: ${r.standards.map((s) => `${s.standard} ${s.clause}`).join(", ") || "older-adult guidance"}`,
                markdown: `${r.rationale.en}\n\n${r.standards.map((s) => `- [${s.standard} ${s.clause} ${s.title.en}](${s.url})`).join("\n")}`,
              },
              properties: { tags: ["accessibility", "older-adults", r.domain], domain: r.domain },
            })),
          },
        },
        automationDetails: { id: `age-anything/${results[0]?.profile.id ?? "run"}/` },
        results: results.flatMap((res) =>
          res.findings.map((f: Finding) => ({
            ruleId: f.ruleId,
            ruleIndex: ruleIndex.get(f.ruleId) ?? -1,
            level: LEVEL[f.severity],
            message: {
              text: `${f.title.en}${f.excerpt ? ` — "${f.excerpt}"` : ""}. ${f.description.en} Fix: ${f.fix.en}`,
            },
            locations: [
              {
                physicalLocation: {
                  artifactLocation: { uri: res.url },
                  region: { startLine: 1 },
                },
                logicalLocations: f.selector ? [{ fullyQualifiedName: f.selector, kind: "element" }] : undefined,
              },
            ],
            partialFingerprints: { "ageAnything/v1": `${f.ruleId}:${f.selector ?? ""}` },
            properties: {
              severity: f.severity,
              profile: res.profile.id,
              measurements: f.measurements,
              standards: f.standards.map((s) => `${s.standard} ${s.clause}`),
              confidence: f.confidence,
            },
          })),
        ),
      },
    ],
  };
}
