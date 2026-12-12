# STACK.md: what age-anything is built with, and why

All versions were checked on **2026-12-12** against the npm registry, release notes or official docs. Every source URL and its fetch date is listed in [`research/stack.md`](research/stack.md), which also covers alternatives in more depth. Items marked **[tested]** were run in this repository, not just read about.

## What we use

| Concern | Choice | Version (date) | Why | Rejected alternatives |
|---|---|---|---|---|
| Runtime | Node.js | `>=22.19.0`; CI on 22, 24, 26 | 22.18 strips TypeScript types by default. 22.19 is Lighthouse 13's floor. 26 is Active LTS. | Bun or Deno as a requirement (the brief says plain `npx`) |
| Language | TypeScript, erasable syntax only | 7.0.2 (GA 2026-07-08) | Node runs our `.ts` directly in development and tests. `erasableSyntaxOnly` makes the compiler reject syntax Node cannot strip. **[tested]**: the MCP server crashed on a parameter property before we turned this on. | Enums or namespaces (Node cannot strip them) |
| Build | tsdown | 0.23.10 (2026-12-10) | Bundles the CLI into ESM JavaScript with `.d.ts` files. Node refuses to strip `.ts` files inside `node_modules`, so a published package has to ship JavaScript. | tsup ("not actively maintained", per its own README); unbuild (no release for 16 months) |
| Package manager | npm (lockfile `package-lock.json`) | bundled with Node | Contributors need nothing extra. Users only run `npx`. | pnpm 12: good, but one more tool to install; see DECISIONS.md D-12 |
| Lint and format | Biome | 2.6.11 | One fast binary for both jobs. | ESLint 10 + Prettier (two tools, slower); oxlint + oxfmt (oxfmt still 0.x) |
| Tests | Vitest + fast-check | 5.1.2 + 4.11.0 | Unit, property, golden and end-to-end tests in one runner. | Jest (weaker ESM support), node:test (no property testing) |
| Browser | playwright-core | 1.66.0 (2026-12-10) | Uses an installed Chrome or Edge if it finds one, and otherwise downloads a headless shell at run time. The `-core` package has **no postinstall script**: npm 12 and pnpm block those by default. | puppeteer (downloads Chrome at postinstall); full `playwright` package |
| PNG | fast-png | 8.0.0 | Pure JavaScript, also runs in the browser demo. | sharp (native binaries, platform-specific installs) |
| GIF | gifenc | 1.0.3 | Zero dependencies. The format has been stable since 1989. | modern-gif |
| Video | WebCodecs in the same headless Chromium, muxed with mediabunny | 1.66.7 | No ffmpeg. **[tested]** on Linux CI. Needs a secure context, so the page is served from `https://age-anything.invalid` through Playwright routing. | ffmpeg-static (postinstall download, about 70 MB) |
| FFT | in-house radix-2 (`src/sim/fft.ts`) | n/a | About 100 lines, tested, and we need 2-D real convolution only. | fft.js (fine too, but one more dependency for little gain) |
| MCP | `@modelcontextprotocol/server` (stdio) | 2.5.0 (2026-12-08) | v2 is the current SDK and still serves 2025-era clients. Tested end to end with `@modelcontextprotocol/client` 2.5.0. | v1 `@modelcontextprotocol/sdk` (legacy) |
| Schema | zod | 4.6.7 | MCP v2 tool input schemas. | |
| Agent skill | Agent Skills `SKILL.md`, using only the six portable frontmatter fields | spec at agentskills.io | Works across agents. A `.claude-plugin/` marketplace entry bundles the skill and the MCP server for Claude Code. | Agent-specific rule files only |
| CI | GitHub Actions: checkout@v7, setup-node@v7, upload-artifact@v7, codeql-action/upload-sarif@v4 | | JavaScript actions must run on node24 (Node 20 actions were removed 2026-09-23). Our action is composite, so this does not apply to it. | |
| Docs site (planned) | Astro Starlight | 0.43.3 | Built-in EN/JA/ZH UI strings, Pagefind search, GitHub Pages. | Docusaurus (heavier, React-only) |
| Baselines (research kit) | axe-core, Lighthouse (optional) | 4.14.1, 13.8.0 | The two tools practitioners already use, to compare against in the study. | |

## Agent hosts we target (as of 2026-12-12)

| Host | How age-anything plugs in | Status |
|---|---|---|
| Claude Code | `/plugin marketplace add TateLyman/age-anything`, or `claude mcp add age-anything -- npx -y age-anything mcp` | the plugin manifest is in the repo; **untested until the repo is public** |
| OpenAI Codex CLI | `~/.codex/config.toml` `[mcp_servers.age-anything]` block, plus the skill folder | config snippet only |
| Grok Build (formerly Cursor) | `.cursor/mcp.json`-style `mcpServers` entry | config snippet only |
| Antigravity (replaced Gemini CLI for free users) | MCP servers entry | config snippet only |
| VS Code (Copilot agent mode) | `.vscode/mcp.json` `servers` entry | config snippet only |

The MCP server itself is tested end to end in `test/e2e/mcp.test.ts`. "Config snippet only" means we have not run that host ourselves, and PROOF.md says so.

## Hardware

No GPU is needed. The simulator runs on the CPU. The full pipeline on a 390×844 phone screenshot at 2× takes about 0.8 s on a CI Linux runner (budget: 15 s, enforced in `scripts/smoke.ts`). A GPU path (WebGPU in the same Chromium) is a possible later optimisation, and DECISIONS.md D-9 says why it is not needed now.
