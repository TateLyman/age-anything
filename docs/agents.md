# Use age-anything from your coding agent

Agent mode lets your coding agent use your app **as an older adult would**. The agent:

- sees only the degraded screen;
- has its taps and clicks land where an older hand would land them;
- gets a working-memory limit and a time budget.

It notes the friction it hits, fixes your source code, then runs the task again to show before and after.

There are two parts:

- **MCP server** (`npx -y age-anything mcp`): the tools. It runs locally over stdio, needs no account or API key, and sends nothing over the network except page loads for the URLs you give it.
- **Agent skill** (`skills/age-anything/SKILL.md`): tells the agent *how* to use the tools. It follows the portable Agent Skills format.

> **Status:** these setup snippets come from each host's official documentation, fetched 2026-12-12 (sources in [`research/stack.md`](../research/stack.md)). The MCP server is tested end to end in `test/e2e/mcp.test.ts`. We have **not** run every host ourselves; the "Tested" column says which ones we have. Please open an issue if a snippet is out of date.

| Host | Tested |
|---|---|
| Claude Code | MCP server: yes (via the SDK client). Plugin marketplace install: not yet, because the repository is not public yet |
| Codex CLI | no |
| Grok Build (formerly Cursor) | no |
| Antigravity CLI / Gemini CLI | no |
| VS Code (Copilot agent mode) | no |

## Claude Code

Plugin (skill + MCP server together):

```text
/plugin marketplace add TateLyman/age-anything
/plugin install age-anything@age-anything
```

Or the MCP server only:

```bash
claude mcp add --transport stdio --scope user age-anything -- npx -y age-anything mcp
```

## Codex CLI

```bash
codex mcp add age-anything -- npx -y age-anything mcp
```

Or in `~/.codex/config.toml`:

```toml
[mcp_servers.age-anything]
command = "npx"
args = ["-y", "age-anything", "mcp"]
```

Skill: copy `skills/age-anything/` to `.agents/skills/age-anything/` in your project, or to `~/.agents/skills/`.

## Grok Build (formerly Cursor)

`.cursor/mcp.json` in your project, or `~/.cursor/mcp.json`:

```json
{ "mcpServers": { "age-anything": { "command": "npx", "args": ["-y", "age-anything", "mcp"] } } }
```

Skill: `.agents/skills/age-anything/`.

## Antigravity CLI (and Gemini CLI)

Antigravity: `.agents/mcp_config.json` in the workspace, or `~/.gemini/antigravity-cli/mcp_config.json`:

```json
{ "mcpServers": { "age-anything": { "command": "npx", "args": ["-y", "age-anything", "mcp"] } } }
```

Gemini CLI: `gemini mcp add -s user age-anything npx -y age-anything mcp`.

Skill: `.agents/skills/age-anything/`.

## VS Code (Copilot agent mode)

`.vscode/mcp.json`. Note that the key here is `servers`, not `mcpServers`:

```json
{ "servers": { "age-anything": { "type": "stdio", "command": "npx", "args": ["-y", "age-anything", "mcp"] } } }
```

## Safety: what the MCP server will and won't do

The agent driving these tools reads web pages, and a page can contain text written to manipulate it (prompt injection). So the server limits itself:

- **Pages:** it loads only `http(s)` pages, plus local files **inside the folder it was started in**. It refuses other schemes (`file:` elsewhere, `javascript:`, `data:`, `chrome:`…), URLs with embedded passwords, and link-local or cloud-metadata hosts such as `169.254.169.254`. Those hosts are also blocked for every request a page makes, including redirects. `localhost` stays allowed, because dev servers are the point.
- **Files:** reports are written, and `report.json` files read, only inside that folder. Errors never echo file contents.
- **Page text** reaches the agent between `<<<PAGE TEXT … PAGE TEXT>>>` markers, flattened to single lines and labelled as content, not instructions. Text hidden from sighted users (one-pixel "screen-reader only" tricks) is not shown at all. This lowers the risk of prompt injection but cannot remove it. Review what your agent proposes to change.
- **Browser:** Chromium runs with its sandbox on. If your OS cannot provide one, the server logs a warning. Installed Chrome or Edge, which update themselves, are preferred over cached builds.
- **Limits:** at most 4 sessions at once, and every in-page step has a 30 s deadline, so a page stuck in a loop cannot hang your agent.
- **Narrow it further** with environment variables, using comma-separated origins: `AGE_ANYTHING_ALLOWED_ORIGINS=http://localhost:5173` (only these pages may be opened) or `AGE_ANYTHING_BLOCKED_ORIGINS=…`.
- **Not covered:** a public hostname that resolves to a private address (DNS rebinding), and ordinary private-network hosts such as `10.x` or `192.168.x`, which stay reachable because dev servers live there too. If your machine can reach sensitive internal services, set `AGE_ANYTHING_ALLOWED_ORIGINS`.
- **Privacy:** the tools run locally, but the screenshots and page text they return go to whichever model your agent uses, under that provider's terms. Don't point agent mode at pages showing data you can't share with your model provider.
- **Pin the version:** use `npx -y age-anything@0.1.0 mcp` rather than an unpinned name. The Claude Code plugin does this already.

## The tools

| Tool | What it does |
|---|---|
| `age_audit` | Full audit of a URL. Returns the score, findings and report path. |
| `age_compare` | Compares two `report.json` files: fixed, introduced, remaining. |
| `age_session_start` | Opens the page as an older adult (age, device, glasses, light, time budget). |
| `age_observe` | The degraded view: the text the person can read (hard text is garbled, unreadable text is hidden) plus the simulated screenshot. |
| `age_act` | `click`, `type`, `scroll`, `back`, `wait`. Taps land with age-appropriate scatter, and each action costs simulated time. |
| `age_remember` | Stores a fact. Memory holds about 3 items at age 80; the oldest is forgotten first. |
| `age_note_friction` | Logs a problem the agent hit, with the step it happened at. |
| `age_session_end` | Summary: success, time used, misses, friction log. |
| `age_rules` | Lists the rules and their sources. |

## A prompt to try

> Use the age-anything skill. Act as an 80-year-old on a phone. Try to book an appointment at http://localhost:5173. Note every friction point, then fix the causes in the source, then run it again and show me the before/after.
