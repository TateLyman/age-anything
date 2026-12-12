/**
 * The report must pass its own rules in a real browser: no sideways
 * scrolling at 320 CSS px (WCAG 1.4.10, 400 % zoom) in either language,
 * every link and button at least 48 px tall, and the language choice kept in
 * the URL when an in-page link is followed.
 */
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchBrowser } from "../../src/capture/browser.ts";
import { renderHtml } from "../../src/report/html.ts";
import { fixtureResult } from "../report-fixture.ts";

let browser: Browser;
let url: string;

beforeAll(async () => {
  browser = (await launchBrowser()).browser;
  const dir = mkdtempSync(join(tmpdir(), "age-report-"));
  const file = join(dir, "index.html");
  writeFileSync(file, renderHtml([fixtureResult()], { lang: "en" }));
  url = pathToFileURL(file).href;
}, 120_000);
afterAll(async () => browser?.close());

describe("report layout", () => {
  for (const width of [320, 390]) {
    for (const lang of ["en", "ja"] as const) {
      it(`does not scroll sideways at ${width} px (${lang})`, async () => {
        const page = await browser.newPage({ viewport: { width, height: 800 } });
        await page.goto(url);
        await page.click(`button[data-set-lang=${lang}]`);
        // Open every disclosure so hidden content is measured too.
        await page.evaluate(() => {
          for (const d of document.querySelectorAll("details")) d.open = true;
        });
        const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
        expect(m.sw).toBeLessThanOrEqual(m.iw);
        const small = await page.evaluate(() =>
          [...document.querySelectorAll("a,button,summary")]
            .filter((e) => {
              const r = e.getBoundingClientRect();
              return r.width > 0 && r.height < 48;
            })
            .map((e) => e.textContent?.trim()),
        );
        expect(small).toEqual([]);
        await page.close();
      });
    }
  }

  it("keeps the language in ?lang= after an in-page link, and updates title and alt text", async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
    await page.goto(url);
    await page.click("button[data-set-lang=ja]");
    expect(await page.title()).toContain("80歳の方にとっての使いやすさ");
    expect(await page.getAttribute(".langs", "aria-label")).toBe("言語");
    await page.click(".toplist a");
    expect(page.url()).toMatch(/[?&]lang=ja/);
    expect(page.url()).toContain("#f-");
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.lang)).toBe("ja");
    // The other language's button stays visible.
    expect(await page.isVisible("button[lang=en]")).toBe(true);
    await page.close();
  });
});
