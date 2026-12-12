/** The complete, JSON-serialisable result of auditing one page with one
 * age profile on one device. This is also the schema of `report.json`. */
import type { Domain, Finding } from "./types.ts";

export interface SimSummaryItem {
  key: string;
  label: { en: string; ja: string };
  /** The value in plain words. */
  value: { en: string; ja: string };
  /** The same value in the models' own units, for experts (optional). */
  technical?: string;
  citations: string[];
}

export interface ScoreBreakdown {
  overall: number;
  byDomain: Record<Domain, number>;
  /** Domains the page gave the rules nothing to examine (e.g. hearing on a
   * page without audio or video). Their byDomain value is 100, but they are
   * left out of `overall` and reports show them as "not checked". */
  notTested?: Domain[];
  /** How the score was computed, in one sentence, for the report. */
  method: string;
}

export interface AuditImages {
  /** Paths relative to the report directory. */
  viewportYou?: string;
  viewportAged?: string;
  fullYou?: string;
  fullAged?: string;
  sideBySide?: string;
  gif?: string;
  mp4?: string;
  /** Per-finding crops keyed by finding id. */
  crops: Record<string, { you: string; aged: string }>;
}

export interface AuditResultJson {
  schemaVersion: 1;
  tool: { name: "age-anything"; version: string };
  url: string;
  title: string;
  lang: string;
  generatedAt: string;
  profile: { id: string; age: number; label: { en: string; ja: string }; conditions: string[] };
  device: { id: string; label: { en: string; ja: string }; viewingDistanceCm: number; input: "mouse" | "touch" };
  score: ScoreBreakdown;
  findings: Finding[];
  simulation: SimSummaryItem[];
  images: AuditImages;
  stats: { texts: number; targets: number; media: number; pageHeightCss: number; truncated: boolean };
  timingsMs: Record<string, number>;
  warnings: string[];
}
