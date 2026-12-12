/**
 * Agent mode end to end: start the MCP server as a child process over stdio
 * (exactly like Claude Code / Codex / Cursor do), list tools, and drive a
 * session on the AgeBench clinic page as an 80-year-old on a phone.
 */
import { fileURLToPath, pathToFileURL } from "node:url";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../..", import.meta.url));
const clinic = pathToFileURL(`${root}bench/agebench/cases/clinic/broken.html`).href;
let client: Client;

type TextBlock = { type: string; text?: string; data?: string };
const textOf = (r: { content?: unknown }) =>
  ((r.content ?? []) as TextBlock[])
    .filter((c) => c.type === "text")
    .map((c) => c.text)
    .join("\n");

beforeAll(async () => {
  client = new Client({ name: "age-anything-test", version: "0" });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [`${root}src/cli.ts`, "mcp"], cwd: root, stderr: "ignore" }));
}, 60_000);
afterAll(async () => client?.close());

describe("MCP server", () => {
  it("lists the agent-mode tools", async () => {
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name);
    for (const n of ["age_audit", "age_compare", "age_session_start", "age_act", "age_observe", "age_remember", "age_note_friction", "age_session_end"]) expect(names).toContain(n);
  });

  it("runs a session: degraded view, perturbed taps, simulated clock, limited memory", async () => {
    const start = await client.callTool({ name: "age_session_start", arguments: { url: clinic, task: "Book an appointment on Monday", age: 80, device: "phone", seed: 7 } });
    const t0 = textOf(start);
    const id = /Session (\S+)/.exec(t0)![1]!;
    expect(t0).toContain("Controls you can see");
    // The perceived screen is an image.
    expect((start.content as TextBlock[]).some((c) => c.type === "image" && (c.data?.length ?? 0) > 1000)).toBe(true);
    // Icon buttons show no hidden names: the person sees icons, not aria labels.
    expect(t0).toMatch(/#\d+ \w+: [⌕☰⚙]/);
    // Tap the tiny "Mon" link a few times; with a 12 px link some taps must miss.
    const mon = Number(/#(\d+) \w+: Mon\b/.exec(t0)![1]);
    const results: string[] = [];
    for (let i = 0; i < 6; i++) {
      const r = await client.callTool({ name: "age_act", arguments: { session: id, action: "click", target: mon } });
      results.push(textOf(r).split("\n")[0]!);
    }
    expect(results.some((r) => /landed on/.test(r))).toBe(true);
    for (let i = 0; i < 5; i++) await client.callTool({ name: "age_remember", arguments: { session: id, note: `note ${i}` } });
    const obs = textOf(await client.callTool({ name: "age_observe", arguments: { session: id } }));
    expect(obs).toMatch(/Your memory \(3\/3\)/); // 80 y → 2.75 ≈ 3 chunks
    expect(obs).not.toContain("note 0");
    await client.callTool({ name: "age_note_friction", arguments: { session: id, note: "Day links too small to tap" } });
    const end = await client.callTool({ name: "age_session_end", arguments: { session: id, success: false, outDir: "/tmp/age-anything-test" } });
    const s = end.structuredContent as { clicks: number; misses: number; simulatedSeconds: number; friction: unknown[] };
    expect(s.clicks).toBe(6);
    expect(s.misses).toBeGreaterThan(0);
    expect(s.simulatedSeconds).toBeGreaterThan(5);
    expect(s.friction.length).toBe(1);
  }, 180_000);
});
