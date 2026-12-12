import { auditUrl } from "../src/audit/audit.ts";
import { launchBrowser } from "../src/capture/browser.ts";
import { DEVICES } from "../src/science/devices.ts";
const { browser } = await launchBrowser();
const u = (c: string, v: string) => new URL(`../bench/agebench/cases/${c}/${v}.html`, import.meta.url).href;
for (const [c, v, dev, corr, light] of [
  ["clinic", "fixed", "phone", "readers", "office"], ["clinic", "fixed", "phone", "none", "office"], ["clinic", "fixed", "phone", "readers", "sunlight"],
  ["transit", "fixed", "desktop", "readers", "office"], ["notice", "fixed", "desktop", "readers", "office"], ["transit", "fixed", "desktop", "progressive", "office"],
] as const) {
  const r = (await auditUrl(browser, u(c, v), { ages: [80], device: DEVICES[dev]!, correction: corr as never, light: light as never })).runs[0]!.result;
  console.log(c, v, dev, corr, light, Math.round(r.score.overall), r.findings.map((f) => `${f.ruleId}:${f.severity}×${f.count}`).join(" "));
}
await browser.close();
