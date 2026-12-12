/**
 * Getting a browser on any machine, with the smallest possible download.
 *
 * `npx age-anything <url>` must work on a fresh Windows, macOS or Linux box
 * with no setup. Most such machines already have a Chromium-family browser:
 * every Windows 11 machine ships Microsoft Edge, and most Macs and many Linux
 * desktops have Google Chrome. Playwright can drive those directly through its
 * "channel" option, so we try them first and download nothing.
 *
 * Order of attempts:
 *   1. AGE_ANYTHING_BROWSER=/path/to/chrome (explicit override)
 *   2. Playwright-managed Chromium / headless shell already on disk
 *      (any version found in the browsers cache; the DevTools protocol we use
 *      is stable across versions)
 *   3. Installed Google Chrome, then Microsoft Edge (Playwright "channels")
 *   4. Download Playwright's chromium-headless-shell (~100 MB) once, into
 *      Playwright's shared cache, after telling the user what is happening.
 */
import { existsSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir, platform } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import type { Browser, LaunchOptions } from "playwright-core";

export interface LaunchResult {
  browser: Browser;
  /** Human-readable description of what was launched, for the report. */
  via: string;
}

function playwrightCacheDirs(): string[] {
  const dirs: string[] = [];
  if (process.env.PLAYWRIGHT_BROWSERS_PATH && process.env.PLAYWRIGHT_BROWSERS_PATH !== "0") {
    dirs.push(process.env.PLAYWRIGHT_BROWSERS_PATH);
  }
  const home = homedir();
  const p = platform();
  if (p === "win32") dirs.push(join(process.env.LOCALAPPDATA ?? join(home, "AppData", "Local"), "ms-playwright"));
  else if (p === "darwin") dirs.push(join(home, "Library", "Caches", "ms-playwright"));
  else dirs.push(join(process.env.XDG_CACHE_HOME ?? join(home, ".cache"), "ms-playwright"));
  return dirs;
}

/** Relative paths of the executable inside a Playwright browser folder. */
function executableCandidates(folder: string): string[] {
  const p = platform();
  const shell = folder.startsWith("chromium_headless_shell");
  if (p === "win32") {
    return shell
      ? ["chrome-headless-shell-win64/chrome-headless-shell.exe", "chrome-win/headless_shell.exe"]
      : ["chrome-win64/chrome.exe", "chrome-win/chrome.exe"];
  }
  if (p === "darwin") {
    return shell
      ? ["chrome-headless-shell-mac-arm64/chrome-headless-shell", "chrome-headless-shell-mac-x64/chrome-headless-shell", "chrome-mac/headless_shell"]
      : [
          "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
          "chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
          "chrome-mac/Chromium.app/Contents/MacOS/Chromium",
        ];
  }
  return shell
    ? ["chrome-headless-shell-linux64/chrome-headless-shell", "chrome-linux/headless_shell"]
    : ["chrome-linux64/chrome", "chrome-linux/chrome"];
}

/** Find any Playwright-managed Chromium build on disk, newest first. */
export function findCachedChromium(): string | undefined {
  for (const dir of playwrightCacheDirs()) {
    if (!existsSync(dir)) continue;
    let entries: string[];
    try {
      entries = readdirSync(dir);
    } catch {
      continue;
    }
    const builds = entries
      .filter((e) => /^chromium(_headless_shell)?-\d+$/.test(e))
      // Prefer the full headless shell (smaller, faster) and newest builds.
      .sort((a, b) => Number(b.split("-").pop()) - Number(a.split("-").pop()) || (a.includes("shell") ? -1 : 1));
    for (const b of builds) {
      for (const rel of executableCandidates(b)) {
        const exe = join(dir, b, rel);
        if (existsSync(exe)) return exe;
      }
    }
  }
  return undefined;
}

function installHeadlessShell(log: (m: string) => void): boolean {
  const require = createRequire(import.meta.url);
  const cli = join(dirname(require.resolve("playwright-core/package.json")), "cli.js");
  log("No Chromium-family browser found. Downloading Playwright's headless Chromium once (~100 MB)...");
  const env = { ...process.env };
  delete env.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD;
  const r = spawnSync(process.execPath, [cli, "install", "--only-shell", "chromium"], { stdio: "inherit", env });
  return r.status === 0;
}

export async function launchBrowser(opts: { log?: (m: string) => void; headless?: boolean } = {}): Promise<LaunchResult> {
  const log = opts.log ?? (() => {});
  const { chromium } = await import("playwright-core");
  const base: LaunchOptions = {
    headless: opts.headless ?? true,
    // Deterministic rendering: no GPU differences between machines, fixed
    // colour profile so screenshots are true sRGB.
    args: ["--force-color-profile=srgb", "--disable-gpu", "--hide-scrollbars", "--font-render-hinting=none"],
  };
  const errors: string[] = [];
  const tryLaunch = async (o: LaunchOptions, via: string): Promise<LaunchResult | undefined> => {
    try {
      return { browser: await chromium.launch({ ...base, ...o }), via };
    } catch (e) {
      errors.push(`${via}: ${(e as Error).message.split("\n")[0]}`);
      return undefined;
    }
  };

  const explicit = process.env.AGE_ANYTHING_BROWSER;
  if (explicit) {
    const r = await tryLaunch({ executablePath: explicit }, `AGE_ANYTHING_BROWSER (${explicit})`);
    if (r) return r;
  }
  const cached = findCachedChromium();
  if (cached) {
    const r = await tryLaunch({ executablePath: cached }, `Playwright Chromium (${cached})`);
    if (r) return r;
  }
  for (const channel of ["chrome", "msedge", "chromium"]) {
    const r = await tryLaunch({ channel }, `installed ${channel}`);
    if (r) return r;
  }
  if (installHeadlessShell(log)) {
    const exe = findCachedChromium();
    if (exe) {
      const r = await tryLaunch({ executablePath: exe }, `downloaded headless shell (${exe})`);
      if (r) return r;
    }
  }
  throw new Error(
    `Could not launch a Chromium-family browser.\nTried:\n  ${errors.join("\n  ")}\n` +
      "Install Google Chrome or Microsoft Edge, or set AGE_ANYTHING_BROWSER to a Chrome executable.",
  );
}
