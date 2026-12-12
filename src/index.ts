/**
 * age-anything library API.
 *
 *   import { launchBrowser, auditUrl, writeReport, DEVICES } from "age-anything";
 *   const { browser } = await launchBrowser();
 *   const run = await auditUrl(browser, "https://example.com", { ages: [80], device: DEVICES.phone });
 *   await writeReport(run, { outDir: "age-report", lang: "en", browser });
 */

export type { AuditOptions, AuditResult, AuditRun, LightLevel, ProfileRun } from "./audit/audit.ts";
export { auditCapture, auditUrl, evaluate, legibilityReference, visionParams } from "./audit/audit.ts";
export type { AgeProfile } from "./audit/profiles.ts";
export { BANDS, DEFAULT_AGE, parseAges, profileFor } from "./audit/profiles.ts";
export type { AuditResultJson } from "./audit/result.ts";
export { ALL_RULES, RULE_METAS } from "./audit/rules/index.ts";
export { score } from "./audit/score.ts";
export type { Domain, Finding, Measurement, RuleMeta, Severity, StandardRef } from "./audit/types.ts";
export { launchBrowser } from "./capture/browser.ts";
export { capturePage, newContext } from "./capture/capture.ts";
export type { PageFacts } from "./capture/facts.ts";
export { captureFromPng } from "./capture/screenshot.ts";
export { badgeSvg, shieldsEndpoint, tierFor, worstSeverity } from "./report/badge.ts";
export { renderHtml } from "./report/html.ts";
export { toSarif } from "./report/sarif.ts";
export { writeReport } from "./report/write.ts";
export { CITATIONS } from "./science/citations.ts";
export type { DeviceProfile } from "./science/devices.ts";
export { DEVICES } from "./science/devices.ts";
export { VERSION } from "./version.ts";
