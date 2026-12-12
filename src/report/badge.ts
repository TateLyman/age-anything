/**
 * "Age-Ready" badge: a local SVG (no network) plus a shields.io endpoint JSON
 * (https://shields.io/badges/endpoint-badge) for READMEs that prefer it.
 *
 * Tiers are deliberately coarse; a precise score invites false precision.
 */
import type { Finding, L10n, Severity } from "../audit/types.ts";

export interface BadgeTier {
  /** English label (badges and machine output). */
  label: string;
  /** Label for reports, in both languages. */
  name: L10n;
  color: string;
  min: number;
}

/** Thresholds on the 0–100 Age-Readiness score. Colours were checked for
 * ≥ 4.5:1 contrast against the white badge text (see test/badge.test.ts). */
export const TIERS: BadgeTier[] = [
  { label: "Age-Ready", name: { en: "Age-Ready", ja: "対応済み" }, color: "#1a6b32", min: 85 },
  { label: "Mostly ready", name: { en: "Mostly ready", ja: "おおむね対応" }, color: "#5b6500", min: 70 },
  { label: "Needs work", name: { en: "Needs work", ja: "改善が必要" }, color: "#9a4a00", min: 50 },
  { label: "Not ready", name: { en: "Not ready", ja: "対応が不十分" }, color: "#b0161e", min: 0 },
];

/** The best tier a page can reach given its worst finding (DECISIONS.md
 * D-19): a critical finding caps it at "Needs work", a serious one at
 * "Mostly ready". Index into TIERS. */
const CAP: Record<Severity, number> = { critical: 2, serious: 1, moderate: 0, minor: 0 };

/** Tier for a score, capped by the worst severity found (if given), so the
 * word never contradicts the findings ("Age-Ready" with a critical problem). */
export function tierFor(score: number, worst?: Severity): BadgeTier {
  const i = Math.max(
    0,
    TIERS.findIndex((t) => score >= t.min),
  );
  return TIERS[Math.max(i, worst ? CAP[worst] : 0)] ?? TIERS[TIERS.length - 1]!;
}

const ORDER: Severity[] = ["critical", "serious", "moderate", "minor"];
/** The most severe severity among findings, if any. */
export function worstSeverity(findings: Pick<Finding, "severity">[]): Severity | undefined {
  return ORDER.find((s) => findings.some((f) => f.severity === s));
}

function esc(s: string) {
  return s.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]!);
}

/** Approximate text width for Verdana 11px (same approach shields uses). */
function textWidth(s: string): number {
  let w = 0;
  for (const ch of s) w += /[A-Z0-9]/.test(ch) ? 7.5 : /[a-z]/.test(ch) ? 6.3 : ch.charCodeAt(0) > 0x2e80 ? 11 : 4.5;
  return Math.ceil(w);
}

export function badgeSvg(score: number, profileLabel: string, worst?: Severity): string {
  const tier = tierFor(score, worst);
  const left = `age ${profileLabel}`;
  const right = `${tier.label} ${Math.round(score)}`;
  const lw = textWidth(left) + 12;
  const rw = textWidth(right) + 12;
  const w = lw + rw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="22" role="img" aria-label="${esc(left)}: ${esc(right)}">
<title>${esc(left)}: ${esc(right)}</title>
<rect width="${lw}" height="22" fill="#333"/>
<rect x="${lw}" width="${rw}" height="22" fill="${tier.color}"/>
<g fill="#fff" font-family="Verdana,DejaVu Sans,sans-serif" font-size="12">
<text x="${lw / 2}" y="15" text-anchor="middle">${esc(left)}</text>
<text x="${lw + rw / 2}" y="15" text-anchor="middle">${esc(right)}</text>
</g></svg>`;
}

export function shieldsEndpoint(score: number, profileLabel: string, worst?: Severity) {
  const tier = tierFor(score, worst);
  return {
    schemaVersion: 1,
    label: `age ${profileLabel}`,
    message: `${tier.label} ${Math.round(score)}`,
    color: tier.color.slice(1),
  };
}
