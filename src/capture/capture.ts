/**
 * Load a URL like a real visitor would, then capture:
 *   - PageFacts (DOM measurements, see facts.ts)
 *   - a viewport screenshot (what you see first)
 *   - a full-page screenshot (capped in height to bound memory/time)
 *   - optional scroll frames for the GIF/video
 */
import type { Browser, BrowserContext, Page } from "playwright-core";
import type { DeviceProfile } from "../science/devices.ts";
import type { RgbaImage } from "../sim/image.ts";
import { decodePng } from "../util/png.ts";
import { STEP_MS, withDeadline } from "../util/deadline.ts";
import { type Calibration, captureCalibration, collectFontFaces, dominantFont } from "./calibration.ts";
import { CLI_POLICY, guardContext, type UrlPolicy } from "./urlpolicy.ts";
import type { PageFacts } from "./facts.ts";
import { extractFacts, initScript, resetMutations } from "./inpage.ts";

export const USER_AGENT_SUFFIX = "age-anything/0.1 (+https://github.com/TateLyman/age-anything)";

export interface CaptureOptions {
  device: DeviceProfile;
  /** Max page height captured, CSS px. */
  maxPageHeight?: number;
  timeoutMs?: number;
  /** How long to watch for self-moving content after load, ms. */
  motionWatchMs?: number;
  /** Capture N scroll frames for animated output. */
  scrollFrames?: number;
  colorScheme?: "light" | "dark";
  locale?: string;
  log?: (m: string) => void;
  /** Which URLs may load (default: the CLI policy, which allows local files). */
  policy?: UrlPolicy;
}

export interface Capture {
  facts: PageFacts;
  viewport: RgbaImage;
  fullPage: RgbaImage;
  /** The full-page image covers page y ∈ [0, fullPageCssHeight). */
  fullPageCssHeight: number;
  scrollFrames: { y: number; image: RgbaImage }[];
  /** Reference text rendered on the same device (see calibration.ts). */
  calibration?: Calibration;
  timings: Record<string, number>;
}

export async function newContext(
  browser: Browser,
  device: DeviceProfile,
  opts: { colorScheme?: "light" | "dark"; locale?: string; policy?: UrlPolicy } = {},
): Promise<BrowserContext> {
  const ua = (
    await browser.newPage().then(async (p) => {
      const u = await p.evaluate(() => navigator.userAgent);
      await p.close();
      return u;
    })
  ).replace("HeadlessChrome", "Chrome");
  const ctx = await browser.newContext({
    viewport: { width: device.viewportCss.width, height: device.viewportCss.height },
    deviceScaleFactor: device.captureScale,
    isMobile: device.kind === "phone" || device.kind === "tablet",
    hasTouch: device.kind === "phone" || device.kind === "tablet",
    userAgent: `${
      device.kind === "phone"
        ? // Same layout as Chrome on Android, so sites serve their phone layout.
          ua.replace(/\(([^)]*)\)/, "(Linux; Android 15; Pixel 9)").replace(/ Safari\//, " Mobile Safari/")
        : ua
    } ${USER_AGENT_SUFFIX}`,
    colorScheme: opts.colorScheme ?? "light",
    locale: opts.locale ?? "en-US",
    reducedMotion: "no-preference",
    serviceWorkers: "block",
  });
  await guardContext(ctx, opts.policy ?? CLI_POLICY);
  await ctx.addInitScript(initScript);
  return ctx;
}

async function settle(page: Page, ms: number) {
  try {
    await page.waitForLoadState("networkidle", { timeout: ms });
  } catch {
    /* busy pages never go idle; that's fine */
  }
}

/** Scroll through the page so lazy-loaded content appears, then return to top. */
async function warmLazyContent(page: Page, maxHeight: number) {
  await withDeadline(
    page.evaluate(async (maxH) => {
      const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
      const limit = Math.min(maxH, document.documentElement.scrollHeight);
      for (let y = 0; y < limit; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
      window.scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 150));
    }, maxHeight),
    STEP_MS,
    "Scrolling through the page",
  );
}

export async function capturePage(page: Page, url: string, opts: CaptureOptions): Promise<Capture> {
  const log = opts.log ?? (() => {});
  const timings: Record<string, number> = {};
  const t0 = performance.now();
  const maxPageHeight = opts.maxPageHeight ?? 6000;
  log(`Loading ${url}`);
  const resp = await page.goto(url, { waitUntil: "load", timeout: opts.timeoutMs ?? 45000 });
  if (resp && resp.status() >= 400) log(`Warning: HTTP ${resp.status()} from ${url}`);
  await settle(page, 5000);
  timings.load = performance.now() - t0;

  await warmLazyContent(page, maxPageHeight);
  await settle(page, 2500);
  // Watch for content that moves on its own (carousels, tickers).
  await withDeadline(page.evaluate(resetMutations), STEP_MS, "Preparing the page");
  const watch = opts.motionWatchMs ?? 4000;
  await page.waitForTimeout(watch);
  const t1 = performance.now();
  const facts = await withDeadline(page.evaluate(extractFacts, { maxTexts: 4000, maxTargets: 2500, observedMs: watch }), STEP_MS * 2, "Reading the page");
  facts.url = url;
  timings.extract = performance.now() - t1;

  const t2 = performance.now();
  const viewport = decodePng(await page.screenshot({ type: "png", animations: "disabled", caret: "hide", timeout: STEP_MS }));
  const fullH = Math.min(facts.pageHeight, maxPageHeight);
  const fullPage = decodePng(
    await page.screenshot({
      type: "png",
      fullPage: true,
      animations: "disabled",
      caret: "hide",
      timeout: STEP_MS * 2,
      clip: { x: 0, y: 0, width: facts.viewport.width, height: Math.max(facts.viewport.height, fullH) },
    }),
  );
  timings.screenshot = performance.now() - t2;

  const scrollFrames: Capture["scrollFrames"] = [];
  const n = opts.scrollFrames ?? 0;
  if (n > 0) {
    const maxY = Math.max(0, Math.min(facts.pageHeight, maxPageHeight) - facts.viewport.height);
    for (let i = 0; i < n; i++) {
      const y = n === 1 ? 0 : Math.round((maxY * i) / (n - 1));
      await withDeadline(
        page.evaluate((yy) => window.scrollTo(0, yy), y),
        STEP_MS,
        "Scrolling",
      );
      await page.waitForTimeout(120);
      scrollFrames.push({ y, image: decodePng(await page.screenshot({ type: "png", animations: "disabled", caret: "hide", timeout: STEP_MS })) });
    }
    await withDeadline(
      page.evaluate(() => window.scrollTo(0, 0)),
      STEP_MS,
      "Scrolling",
    );
  }
  const t3 = performance.now();
  const fontFaces = await collectFontFaces(page).catch(() => [] as string[]);
  const d = opts.device;
  const calibration = await captureCalibration(
    page.context().browser()!,
    { viewport: d.viewportCss, deviceScaleFactor: d.captureScale, isMobile: d.kind === "phone" || d.kind === "tablet", hasTouch: d.input === "touch" },
    dominantFont(facts.texts),
    fontFaces,
    opts.policy ?? CLI_POLICY,
  );
  timings.calibration = performance.now() - t3;
  return { facts, viewport, fullPage, calibration, fullPageCssHeight: fullPage.height / opts.device.captureScale, scrollFrames, timings };
}
