/**
 * CI smoke test: run the *built* CLI on the AgeBench clinic page exactly as a
 * user would, check every output file exists, and enforce time budgets.
 * Budgets are generous for slow CI runners; measured numbers are printed so
 * PROOF.md can cite them.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const out = "smoke-report";
const t0 = performance.now();
const r = spawnSync(process.execPath, ["dist/cli.js", "bench/agebench/cases/clinic/broken.html", "--device", "phone", "--out", out, "--quiet", "--lang", "ja"], {
  encoding: "utf8",
});
const totalMs = performance.now() - t0;
process.stdout.write(r.stdout);
process.stderr.write(r.stderr);
if (r.status !== 0) throw new Error(`CLI exited with ${r.status}`);
const files = ["index.html", "report.json", "report.sarif", "badge.svg", "badge.json", "img/you.png", "img/age-80.png", "img/compare-age-80.png", "img/compare-age-80.gif"];
for (const f of files) if (!existsSync(join(out, f))) throw new Error(`missing ${f}`);
const mp4 = join(out, "img/compare-age-80.mp4");
console.log(`MP4: ${existsSync(mp4) ? `${statSync(mp4).size} bytes` : "not produced on this OS (reported in warnings)"}`);
const json = JSON.parse(readFileSync(join(out, "report.json"), "utf8"));
const sarif = JSON.parse(readFileSync(join(out, "report.sarif"), "utf8"));
if (sarif.version !== "2.1.0" || !sarif.runs[0].results.length) throw new Error("bad SARIF");
const html = readFileSync(join(out, "index.html"), "utf8");
if (!html.includes('lang="ja"') || !html.includes('lang="en"')) throw new Error("report is not bilingual");
console.log(JSON.stringify({ score: Math.round(json.score.overall), findings: json.findings.length, totalMs: Math.round(totalMs), timings: json.timingsMs }));
// Budgets (ms). The phone page is 780×1688 device px.
const budgets = { total: 90_000, simulate: 15_000 };
if (totalMs > budgets.total) throw new Error(`total ${Math.round(totalMs)} ms > budget ${budgets.total}`);
if (json.timingsMs.simulate > budgets.simulate) throw new Error(`simulate ${Math.round(json.timingsMs.simulate)} ms > budget ${budgets.simulate}`);
console.log("smoke test passed");
