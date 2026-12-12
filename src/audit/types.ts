/**
 * Findings: the unit of output. Every finding must be explainable to a
 * designer *and* defensible to a reviewer, so each one carries:
 *   - where   (selector, page rectangle, screenshot crop)
 *   - what    (a measured value vs. a threshold, in human units)
 *   - why     (the rule, the standards clause, the study behind it)
 *   - how bad (severity and how many people it plausibly affects)
 */
import type { Rect } from "../capture/facts.ts";

export type Domain = "vision" | "motor" | "cognition" | "hearing";
export type Severity = "critical" | "serious" | "moderate" | "minor";

export const SEVERITY_WEIGHT: Record<Severity, number> = {
  critical: 10,
  serious: 5,
  moderate: 2,
  minor: 0.5,
};

/** A localised string: English is required, Japanese strongly expected.
 * Chinese is optional (README/docs only for now). */
export interface L10n {
  en: string;
  ja: string;
}

export interface StandardRef {
  /** e.g. "WCAG22", "JISX8341-3", "ISO24509", "WAI-AGE" */
  standard: string;
  /** e.g. "1.4.3", "2.5.8" */
  clause: string;
  /** The official title: W3C English, and the WAIC Japanese translation
   * (for JIS X 8341-3 the JIS title, and the matching WCAG 2.0 English). */
  title: L10n;
  url: string;
  level?: "A" | "AA" | "AAA";
  /** True when this finding is a strict failure of that clause; false when
   * the clause is related guidance but the finding goes beyond it (most
   * age-specific findings are stricter than WCAG). */
  strictFailure: boolean;
}

export interface Measurement {
  /** What was measured, in plain words, e.g. "Font size" / "文字サイズ". */
  name: L10n;
  value: number;
  threshold: number;
  unit: string;
  /** "min" = value must be ≥ threshold; "max" = value must be ≤ threshold. */
  direction: "min" | "max";
  /** Context only: there is no pass/fail line, so reports show no "Needed"
   * value (the threshold is kept for the JSON). */
  informational?: boolean;
}

export interface Finding {
  id: string;
  ruleId: string;
  domain: Domain;
  severity: Severity;
  title: L10n;
  /** One-paragraph plain-language explanation of the experience. */
  description: L10n;
  /** Concrete fix suggestion. */
  fix: L10n;
  selector?: string;
  rect?: Rect;
  /** Short excerpt of the affected text/control name. */
  excerpt?: string;
  measurements: Measurement[];
  standards: StandardRef[];
  /** Keys into the citation registry (science/citations.ts). */
  citations: string[];
  /** Number of page elements this (grouped) finding covers. */
  count: number;
  /** Up to 25 affected elements (worst first), for SARIF and agent mode. */
  instances?: { selector: string; rect: Rect; excerpt?: string; value?: number }[];
  /** Confidence that this is a real problem (0..1), to support precision
   * trade-offs in AgeBench. */
  confidence: number;
}

export interface RuleMeta {
  id: string;
  domain: Domain;
  title: L10n;
  /** What the rule checks and why, for docs and SARIF rule descriptions. */
  rationale: L10n;
  citations: string[];
  standards: StandardRef[];
  /** Which simulation components the rule depends on (for ablations). */
  uses: SimComponent[];
}

export type SimComponent = "acuity" | "csf" | "defocus" | "lens" | "scatter" | "pupil" | "color" | "motor" | "cognition" | "hearing" | "situational";
