/**
 * MCP server (stdio): exposes age-anything to any agent that speaks the
 * Model Context Protocol — Claude Code, Codex, Cursor, Gemini/Antigravity
 * CLI, and others.
 *
 * Tools
 *   age_audit          instant audit of a URL → score, findings, report path
 *   age_compare        compare two report.json files (before/after a fix)
 *   age_session_start  open a page AS the simulated person (agent mode)
 *   age_act            click / type / scroll / back / wait, with perturbed pointing
 *   age_observe        look at the current screen again
 *   age_remember       keep a note (limited working memory)
 *   age_note_friction  log a problem the person ran into
 *   age_session_end    finish, get the session log (JSON) for the report
 *
 * Local only: the server talks to the agent over stdin/stdout and to the
 * pages the agent names. Nothing else leaves the machine.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import type { Browser } from "playwright-core";
import { z } from "zod";
import { type Action, AgentSession, type Observation } from "../agent/session.ts";
import { auditUrl } from "../audit/audit.ts";
import type { AuditResultJson } from "../audit/result.ts";
import { ALL_RULES } from "../audit/rules/index.ts";
import { launchBrowser } from "../capture/browser.ts";
import { compareResults, comparisonMarkdown } from "../report/compare.ts";
import { writeReport } from "../report/write.ts";
import { DEVICES } from "../science/devices.ts";
import { VERSION } from "../version.ts";

let browserP: Promise<Browser> | undefined;
const browser = () => {
  browserP ??= launchBrowser({ log: (m) => process.stderr.write(`[age-anything] ${m}\n`) }).then((r) => r.browser);
  return browserP;
};
const sessions = new Map<string, AgentSession>();

const deviceSchema = z.enum(["desktop", "laptop", "phone", "tablet"]).default("phone");
const text = (s: string) => ({ type: "text" as const, text: s });

function observationContent(o: Observation, header?: string) {
  const lines = [
    header ?? "",
    `Screen: ${o.title} — ${o.url}`,
    `Simulated time used: ${o.clockS}s of ${o.budgetS}s${o.gaveUp ? " — TIME IS UP, the person has given up" : ""}`,
    `Your memory (${o.memory.length}/${o.memoryCapacity}): ${o.memory.length ? o.memory.map((m) => `“${m}”`).join("; ") : "(empty)"}`,
    "",
    "What you can read (▒ = letters you cannot make out):",
    ...o.texts.slice(0, 120).map((t) => `  ${t.readability === "clear" ? "" : `[${t.readability}] `}${t.text.slice(0, 200)}`),
    "",
    "Controls you can see (use the number to act on one):",
    ...o.targets.slice(0, 150).map((t) => `  #${t.id} ${t.kind}: ${t.label}  (${t.rect.w}×${t.rect.h}px at ${t.rect.x},${t.rect.y})`),
  ].filter((l, i) => i > 0 || l);
  return [text(lines.join("\n")), { type: "image" as const, data: Buffer.from(o.image).toString("base64"), mimeType: "image/png" }];
}

export function createServer(): McpServer {
  const server = new McpServer({ name: "age-anything", version: VERSION });

  server.registerTool(
    "age_audit",
    {
      title: "Audit a page for older adults",
      description:
        "Simulate how a typical older adult (vision, pointing, understanding, hearing) experiences a web page and return a score, prioritised findings with evidence and fixes, and the path of a bilingual HTML report. Works on any URL, including a local dev server (e.g. http://localhost:3000). Not a medical tool.",
      inputSchema: z.object({
        url: z.string().describe("Page URL, e.g. https://example.com or http://localhost:5173"),
        age: z.number().int().min(20).max(100).default(80),
        device: deviceSchema,
        outDir: z.string().default("age-report").describe("Folder for the report (relative to the current directory)"),
        lang: z.enum(["en", "ja"]).default("en"),
      }),
      annotations: { readOnlyHint: false, openWorldHint: true, idempotentHint: true },
    },
    async ({ url, age, device, outDir, lang }) => {
      const b = await browser();
      const run = await auditUrl(b, url, { ages: [age], device: DEVICES[device]! });
      const out = resolve(outDir);
      const w = await writeReport(run, { outDir: out, lang, media: false, browser: b });
      const r = w.results[0]!;
      const summary = {
        score: Math.round(r.score.overall),
        byDomain: Object.fromEntries(Object.entries(r.score.byDomain).map(([k, v]) => [k, Math.round(v)])),
        report: w.html,
        json: w.json,
        findings: r.findings.slice(0, 25).map((f) => ({
          id: f.id,
          rule: f.ruleId,
          severity: f.severity,
          title: f.title.en,
          fix: f.fix.en,
          count: f.count,
          where: (f.instances ?? []).slice(0, 5).map((i) => ({ selector: i.selector, text: i.excerpt })),
          evidence: f.measurements.map((m) => `${m.name}: ${round(m.value)} ${m.unit} (needs ${m.direction === "min" ? "≥" : "≤"} ${round(m.threshold)})`),
        })),
      };
      return { content: [text(JSON.stringify(summary, null, 2))], structuredContent: summary };
    },
  );

  server.registerTool(
    "age_compare",
    {
      title: "Compare before/after reports",
      description:
        "Compare two age-anything report.json files (before and after a fix). Returns the score change, what was fixed, what is new, as Markdown ready for a PR description.",
      inputSchema: z.object({ before: z.string(), after: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ before, after }) => {
      const load = async (p: string) => {
        const j = JSON.parse(await readFile(resolve(p), "utf8")) as AuditResultJson | AuditResultJson[];
        return Array.isArray(j) ? j[0]! : j;
      };
      const c = compareResults(await load(before), await load(after));
      return { content: [text(comparisonMarkdown(c))], structuredContent: c as unknown as Record<string, unknown> };
    },
  );

  server.registerTool(
    "age_session_start",
    {
      title: "Use a page as an older adult",
      description:
        "Open a page AS the simulated person and try to complete a task. You will see only what they can see (a simulated screenshot; unreadable text is hidden or shown with ▒), your clicks/taps land where their pointing would land, and a simulated clock runs with their reading, decision and movement times. Use age_act to act, age_note_friction whenever something is hard, and age_session_end when done or stuck.",
      inputSchema: z.object({
        url: z.string(),
        task: z.string().describe("What the person is trying to do, in their words, e.g. 'Book a flu shot for Tuesday'"),
        age: z.number().int().min(20).max(100).default(80),
        device: deviceSchema,
        timeBudgetSeconds: z.number().int().min(30).max(3600).default(300),
        seed: z.number().int().default(1).describe("Random seed for pointing scatter (same seed → same run)"),
      }),
      annotations: { openWorldHint: true },
    },
    async ({ url, task, age, device, timeBudgetSeconds, seed }) => {
      const s = new AgentSession(await browser(), { url, task, age, device: DEVICES[device]!, timeBudgetS: timeBudgetSeconds, seed });
      const o = await s.start();
      sessions.set(s.id, s);
      return { content: observationContent(o, `Session ${s.id} — you are ${age} years old, using a ${device}. Task: ${task}`) };
    },
  );

  const getSession = (id: string) => {
    const s = sessions.get(id);
    if (!s) throw new Error(`No session ${id}. Start one with age_session_start.`);
    return s;
  };

  server.registerTool(
    "age_act",
    {
      title: "Act on the page as the simulated person",
      description: "Click/tap a control by its number, type into a field, scroll, go back, or wait. Pointing is perturbed like an older adult's, so check where your click landed.",
      inputSchema: z.object({
        session: z.string(),
        action: z.enum(["click", "type", "scroll", "back", "wait"]),
        target: z.number().int().optional().describe("Control number for click/type"),
        text: z.string().optional().describe("Text to type"),
        direction: z.enum(["down", "up"]).optional(),
        seconds: z.number().optional(),
      }),
      annotations: { openWorldHint: true },
    },
    async ({ session, action, target, text: t, direction, seconds }) => {
      const s = getSession(session);
      let a: Action;
      if (action === "click") a = { type: "click", target: target ?? -1 };
      else if (action === "type") a = { type: "type", target: target ?? -1, text: t ?? "" };
      else if (action === "scroll") a = { type: "scroll", direction: direction ?? "down" };
      else if (action === "back") a = { type: "back" };
      else a = { type: "wait", seconds: seconds ?? 2 };
      const { result, observation } = await s.act(a);
      return { content: observationContent(observation, result) };
    },
  );

  server.registerTool(
    "age_observe",
    { title: "Look at the screen again", description: "Return the current simulated screen.", inputSchema: z.object({ session: z.string() }), annotations: { readOnlyHint: true } },
    async ({ session }) => ({ content: observationContent(await getSession(session).observe()) }),
  );

  server.registerTool(
    "age_remember",
    {
      title: "Keep a note in (limited) memory",
      description: "Remember something for later. The person can only hold a few things at once; the oldest note is forgotten when memory is full.",
      inputSchema: z.object({ session: z.string(), note: z.string() }),
    },
    async ({ session, note }) => {
      const m = getSession(session).remember(note);
      return { content: [text(`Memory now: ${m.map((x) => `“${x}”`).join("; ")}`)] };
    },
  );

  server.registerTool(
    "age_note_friction",
    {
      title: "Log a problem",
      description:
        "Record something the person struggled with (couldn't read, missed a button, didn't understand a word, ran out of time). These notes become the evidence for fixes.",
      inputSchema: z.object({ session: z.string(), note: z.string(), target: z.number().int().optional() }),
    },
    async ({ session, note, target }) => {
      getSession(session).note(note, target);
      return { content: [text("Noted.")] };
    },
  );

  server.registerTool(
    "age_session_end",
    {
      title: "Finish the session",
      description: "End the session and save its log (time used, misses, friction notes, steps) as JSON. Report whether the task succeeded.",
      inputSchema: z.object({ session: z.string(), success: z.boolean(), notes: z.string().optional(), outDir: z.string().default("age-report") }),
    },
    async ({ session, success, notes, outDir }) => {
      const s = getSession(session);
      const summary = s.summary({ success, notes });
      await s.close();
      sessions.delete(session);
      const dir = resolve(outDir);
      await mkdir(dir, { recursive: true });
      const file = join(dir, `session-${summary.sessionId}.json`);
      await writeFile(file, `${JSON.stringify(summary, null, 2)}\n`);
      const { steps: _steps, ...short } = summary;
      return { content: [text(`Saved ${file}\n${JSON.stringify(short, null, 2)}`)], structuredContent: { ...short, file } };
    },
  );

  server.registerTool(
    "age_rules",
    { title: "List rules", description: "List every age-anything rule with its domain and rationale.", inputSchema: z.object({}), annotations: { readOnlyHint: true } },
    async () => ({ content: [text(ALL_RULES.map((r) => `${r.meta.id} (${r.meta.domain}): ${r.meta.title.en} — ${r.meta.rationale.en}`).join("\n\n"))] }),
  );

  return server;
}

const round = (v: number) => (Math.abs(v) >= 10 ? Math.round(v) : Math.round(v * 100) / 100);

export async function startMcpServer(): Promise<void> {
  const handle = serveStdio(() => createServer());
  const shutdown = async () => {
    for (const s of sessions.values()) await s.close();
    if (browserP) await (await browserP).close().catch(() => {});
    await handle.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  process.stdin.on("end", shutdown);
}
