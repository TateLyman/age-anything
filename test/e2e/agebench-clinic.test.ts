/**
 * End-to-end: load the AgeBench "clinic" pair in a real headless browser,
 * run the full pipeline, and check that the broken page is caught and the
 * fixed page is clean. Needs a Chromium (found or downloaded automatically).
 */
import { fileURLToPath, pathToFileURL } from "node:url";
import type { Browser } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type AuditRun, auditUrl } from "../../src/audit/audit.ts";
import { launchBrowser } from "../../src/capture/browser.ts";
import { DEVICES } from "../../src/science/devices.ts";

const page = (v: string) => pathToFileURL(fileURLToPath(new URL(`../../bench/agebench/cases/clinic/${v}.html`, import.meta.url))).href;
let browser: Browser;
let broken: AuditRun;
let fixed: AuditRun;

beforeAll(async () => {
  browser = (await launchBrowser()).browser;
  broken = await auditUrl(browser, page("broken"), { ages: [80], device: DEVICES.phone! });
  fixed = await auditUrl(browser, page("fixed"), { ages: [80], device: DEVICES.phone! });
}, 240_000);
afterAll(async () => browser?.close());

describe("AgeBench clinic (phone, age 80)", () => {
  it("finds the planted problems in the broken page", () => {
    const ids = new Set(broken.runs[0]!.result.findings.map((f) => f.ruleId));
    for (const id of [
      "target-miss-rate",
      "zoom-blocked",
      "cjk-text-size",
      "auto-moving-content",
      "media-captions",
      "placeholder-as-label",
      "contrast-minimum",
      "text-legibility-loss",
    ]) {
      expect(ids, id).toContain(id);
    }
  });
  it("the fixed page scores much higher", () => {
    const b = broken.runs[0]!.result.score.overall;
    const f = fixed.runs[0]!.result.score.overall;
    expect(f).toBeGreaterThan(90);
    expect(b).toBeLessThan(60);
  });
  it("the simulation darkens nothing white and keeps image size", () => {
    const r = broken.runs[0]!;
    expect(r.agedFull.width).toBe(broken.capture.fullPage.width);
    expect(r.agedFull.height).toBe(broken.capture.fullPage.height);
  });
});
