#!/usr/bin/env node
/**
 * age-anything command line.
 *
 *   npx age-anything https://example.com
 *   npx age-anything localhost:3000 --device phone --age 65,75,85
 *   npx age-anything design.png --device phone
 *
 * Everything runs on this machine. The only network traffic is loading the
 * page you name (and, once, downloading a headless browser if none is found).
 */
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { type AuditRun, auditCapture, auditUrl, type LightLevel } from "./audit/audit.ts";
import { DEVICE_LABEL, DOMAIN_LABEL, SEV_LABEL } from "./audit/labels.ts";
import { DEFAULT_AGE, parseAges } from "./audit/profiles.ts";
import { ALL_RULES } from "./audit/rules/index.ts";
import { launchBrowser } from "./capture/browser.ts";
import { captureFromPng } from "./capture/screenshot.ts";
import { TIERS, tierFor, worstSeverity } from "./report/badge.ts";
import { cut } from "./report/html.ts";
import { writeReport } from "./report/write.ts";
import { DEVICES } from "./science/devices.ts";
import { AMBIENT, type Correction } from "./science/vision.ts";
import { VERSION } from "./version.ts";

const HELP = `age-anything ${VERSION} — experience any app as an 80-year-old. Then fix it.

Usage
  age-anything <url | localhost:port | file.html | screenshot.png> [options]
  age-anything compare <before.json> <after.json>   what a fix changed (Markdown)
  age-anything rules            list every rule
  age-anything mcp              start the MCP server (agent mode)

Options
  --age <n|list|bands>   age(s) to simulate: 80 (default), 65,75,85, or "bands"
  --device <name>        desktop (default), laptop, phone, tablet
  --glasses <kind>       readers (default), progressive, none
  --light <level>        office (default), daylight, sunlight
  --out <dir>            report folder (default: ./age-report)
  --lang <en|ja>         report language (default: from your system)
  --no-media             skip the GIF/MP4 animation (faster)
  --max-height <px>      analyse at most this much of the page (default 5000)
  --fail-under <score>   exit with code 1 if the score is below this (for CI)
  --json                 print the JSON result to stdout instead of a summary
  --open                 open the report in your browser when done
  --quiet                no progress messages
  -v, --version          print the version
  -h, --help             show this help

This is a design and research tool, not a medical device.
Docs: https://github.com/TateLyman/age-anything`;

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code: string, s: string) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
const bold = (s: string) => c("1", s);
const dim = (s: string) => c("2", s);
/** Severity words are coloured AND spelled out; nothing a reader must see is
 * dimmed (SGR 2 is unreadable in many terminal themes). */
const SEV_COLOR = { critical: "31;1", serious: "31;1", moderate: "33;1", minor: "1" } as const;

function systemLang(): "en" | "ja" {
  const l = process.env.LC_ALL || process.env.LC_MESSAGES || process.env.LANG || Intl.DateTimeFormat().resolvedOptions().locale || "";
  return /^ja/i.test(l) ? "ja" : "en";
}

/** Turn what the user typed into something we can load. */
export function resolveTarget(input: string): { kind: "url"; url: string } | { kind: "png"; path: string } {
  if (/^https?:\/\//i.test(input) || /^file:\/\//i.test(input)) return { kind: "url", url: input };
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(input) || /^:\d+$/.test(input)) {
    return { kind: "url", url: `http://${input.startsWith(":") ? `localhost${input}` : input}` };
  }
  if (existsSync(input)) {
    const abs = resolve(input);
    if (/\.png$/i.test(abs)) return { kind: "png", path: abs };
    return { kind: "url", url: pathToFileURL(abs).href };
  }
  if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/.*)?$/.test(input)) return { kind: "url", url: `https://${input}` };
  throw new Error(`Can't tell what "${input}" is. Give a URL (https://…), localhost:PORT, an .html file or a .png screenshot.`);
}

function oneOf<T extends string>(name: string, v: string, allowed: readonly T[]): T {
  if (!(allowed as readonly string[]).includes(v)) throw new Error(`--${name} must be one of: ${allowed.join(", ")} (got "${v}")`);
  return v as T;
}

function printSummary(run: AuditRun, outHtml: string, lang: "en" | "ja") {
  const L = (f: { en: string; ja: string }) => f[lang];
  const ja = lang === "ja";
  const top = TIERS[0]!;
  for (const pr of run.runs) {
    const r = pr.result;
    const s = r.score.overall;
    const tier = tierFor(s, worstSeverity(r.findings));
    const dev = DEVICE_LABEL[r.device.id] ?? r.device.label;
    const notTested = new Set(r.score.notTested ?? []);
    console.log(`\n${bold(L(r.profile.label))} · ${L(dev)}`);
    console.log(
      ja
        ? `  ${bold(`スコア ${Math.round(s)}/100`)}：${bold(L(tier.name))}（${top.min}点以上で「${top.name.ja}」）`
        : `  ${bold(`Score ${Math.round(s)}/100`)}: ${bold(L(tier.name))} (${top.min}+ is ${top.name.en})`,
    );
    console.log(
      `  ${(["vision", "motor", "cognition", "hearing"] as const)
        .map((d) => (notTested.has(d) ? `${L(DOMAIN_LABEL[d])}${ja ? "：確認対象なし" : ": not checked"}` : `${L(DOMAIN_LABEL[d])} ${Math.round(r.score.byDomain[d])}`))
        .join(" · ")}`,
    );
    // One line per rule; the per-severity split is for scoring only.
    const seen = new Set<string>();
    const groups = r.findings.filter((f) => !seen.has(f.ruleId) && seen.add(f.ruleId));
    const shown = groups.slice(0, 5);
    for (const [i, f] of shown.entries()) {
      const sev = ja ? L(SEV_LABEL[f.severity]) : SEV_LABEL[f.severity].en.toUpperCase();
      const ex = f.excerpt ? (ja ? ` 「${cut(f.excerpt, 50)}」` : ` — “${cut(f.excerpt, 50)}”`) : "";
      console.log(`  ${i + 1}. ${c(SEV_COLOR[f.severity], ja ? sev + " ".repeat(Math.max(1, 7 - 2 * sev.length)) : sev.padEnd(9))} ${L(f.title)}${ex}`);
    }
    const more = groups.length - shown.length;
    if (more > 0) console.log(ja ? `     …ほか${more}件はレポートをご覧ください。` : `     …and ${more} more in the report.`);
  }
  console.log(`\n${lang === "ja" ? "レポート" : "Report"}: ${bold(outHtml)}`);
}

async function openFile(path: string) {
  const { spawn } = await import("node:child_process");
  const cmd = process.platform === "win32" ? "cmd" : process.platform === "darwin" ? "open" : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", path] : [path];
  spawn(cmd, args, { detached: true, stdio: "ignore" }).unref();
}

export async function main(argv = process.argv.slice(2)): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      age: { type: "string" },
      device: { type: "string", default: "desktop" },
      glasses: { type: "string", default: "readers" },
      light: { type: "string", default: "office" },
      out: { type: "string", default: "age-report" },
      lang: { type: "string" },
      "no-media": { type: "boolean", default: false },
      "max-height": { type: "string" },
      "fail-under": { type: "string" },
      json: { type: "boolean", default: false },
      open: { type: "boolean", default: false },
      quiet: { type: "boolean", default: false },
      scale: { type: "string" },
      version: { type: "boolean", short: "v", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.version) {
    console.log(VERSION);
    return 0;
  }
  const cmd = positionals[0];
  if (values.help || !cmd) {
    console.log(HELP);
    return values.help ? 0 : 2;
  }
  if (cmd === "rules") {
    for (const r of ALL_RULES) console.log(`${r.meta.id.padEnd(32)} ${r.meta.domain.padEnd(10)} ${r.meta.title.en}`);
    return 0;
  }
  if (cmd === "compare") {
    const [, before, after] = positionals;
    if (!before || !after) throw new Error("Usage: age-anything compare <before/report.json> <after/report.json>");
    const { readFile } = await import("node:fs/promises");
    const { compareResults, comparisonMarkdown } = await import("./report/compare.ts");
    const load = async (p: string) => {
      const j = JSON.parse(await readFile(resolve(p), "utf8"));
      return Array.isArray(j) ? j[0] : j;
    };
    const c = compareResults(await load(before), await load(after));
    console.log(values.json ? JSON.stringify(c, null, 2) : comparisonMarkdown(c));
    return 0;
  }
  if (cmd === "mcp") {
    const { startMcpServer } = await import("./mcp/server.ts");
    await startMcpServer();
    return -1; // keep running
  }

  const lang = oneOf("lang", values.lang ?? systemLang(), ["en", "ja"] as const);
  const ages = values.age ? parseAges(values.age) : [DEFAULT_AGE];
  const deviceId = oneOf("device", values.device!, Object.keys(DEVICES));
  const device = DEVICES[deviceId]!;
  const correction = oneOf<Correction>("glasses", values.glasses!, ["readers", "progressive", "none"]);
  const light = oneOf<LightLevel>("light", values.light!, Object.keys(AMBIENT) as LightLevel[]);
  const quiet = values.quiet || values.json;
  const log = (m: string) => {
    if (!quiet) process.stderr.write(`${dim(`· ${m}`)}\n`);
  };
  const target = resolveTarget(cmd);
  const outDir = resolve(values.out!);
  const maxPageHeight = values["max-height"] ? Number(values["max-height"]) : undefined;

  const t0 = performance.now();
  let browser: Awaited<ReturnType<typeof launchBrowser>>["browser"] | undefined;
  try {
    const needBrowser = target.kind === "url" || !values["no-media"];
    if (needBrowser) {
      const launched = await launchBrowser({ log });
      browser = launched.browser;
      log(`Browser: ${launched.via}`);
    }
    let run: AuditRun;
    if (target.kind === "url") {
      run = await auditUrl(browser!, target.url, { ages, device, correction, light, maxPageHeight, log });
    } else {
      const { capture } = await captureFromPng(target.path, device, values.scale ? Number(values.scale) : undefined);
      log("Screenshot mode: no page structure, so only the visual simulation and pixel checks run.");
      run = auditCapture(capture, { ages, device, correction }, light, log);
      for (const r of run.runs) r.result.warnings.push("Screenshot mode: rules that need the page structure (text sizes, targets, labels, media) were not run.");
    }
    const written = await writeReport(run, { outDir, lang, media: !values["no-media"], browser, log });
    log(`Done in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
    if (values.json) console.log(JSON.stringify(written.results.length === 1 ? written.results[0] : written.results, null, 2));
    else printSummary(run, written.html, lang);
    if (values.open) await openFile(written.html);
    const failUnder = values["fail-under"] ? Number(values["fail-under"]) : undefined;
    if (failUnder !== undefined && written.results.some((r) => r.score.overall < failUnder)) {
      if (!quiet) console.error(`Score below --fail-under ${failUnder}`);
      return 1;
    }
    return 0;
  } finally {
    await browser?.close();
  }
}

// Run when executed directly (not when imported by tests).
const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly || process.argv[1]?.endsWith("age-anything")) {
  main().then(
    (code) => {
      if (code >= 0) process.exitCode = code;
    },
    (e: Error) => {
      console.error(`age-anything: ${e.message}`);
      if (process.env.DEBUG) console.error(e.stack);
      process.exitCode = 2;
    },
  );
}
