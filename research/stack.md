# age-anything — tech-stack research (state of the art as of 2026-12-12)

All facts were checked on **2026-12-12** against official docs, changelogs, the npm registry (`npm view <pkg> version time`) or by running code in this sandbox (Linux x64, Node 22.23.5).
The "Sources" section at the end lists every URL with its fetch date and the page or release date where one was shown.
Items marked **[tested]** were run locally, not just read.

---

## 0. TL;DR: recommended stack

| Concern | Pick (exact version, release date) | Notes |
|---|---|---|
| Runtime floor | **Node `>=22.19.0`** (`engines`), CI on 22 / 24 / 26 | 26 = Active LTS, 24 = Maintenance LTS, 22 = Maintenance (EOL 2027-04-30) |
| Language | TypeScript **7.0.2** (Go-native `tsc`, 7.0 GA 2026-07-08) for type-checking | Keep sources "erasable-only" (no enums, namespaces or parameter properties) so Node can run `.ts` directly |
| Build | **tsdown 0.23.10** (2026-12-10; Rolldown 1.5.0) | tsup 9.0.0 README: "not actively maintained … use tsdown" |
| Package manager (dev) | **pnpm 12.29.0** (2026-12-09), via `pnpm/action-setup@v6` | Corepack is not shipped from Node 25 on. Users only need `npx`. |
| Lint + format | **Biome 2.6.11** (v2.6 released 2026-10-15) | Alternatives: oxlint 1.97.0 + oxfmt 0.82.0 (still 0.x), ESLint 10.17.0 |
| Tests | **Vitest 5.1.2** (5.0 released 2026-09-03) + `@vitest/browser-playwright` 5.1.2; **fast-check 4.11.0** + `@fast-check/vitest` 0.6.2 | Vitest 5 needs Node >= 22.12 |
| Browser | **playwright-core 1.66.0** (2026-12-10; Chromium 160.0.8195.19) | Order: `channel:'chrome'`, then `'msedge'`, then the cached headless shell, then download `chromium-headless-shell` (about 105–137 MB zip) |
| PNG | **fast-png 8.0.0** (2025-12-18, pure JS, only dependency is fflate) | Works in both Node and the static web demo |
| GIF | **gifenc 1.0.3** (zero dependencies; frozen since 2022, format is stable) | Alternative: modern-gif 2.1.0 |
| FFT (if needed) | **fft.js 4.0.4** (radix-4, zero dependencies) or a small in-house FFT | Gaussian or separable blur is usually enough for age simulation |
| Video | **WebCodecs inside the already-launched headless Chromium** + **Mediabunny 1.66.7** for muxing (MP4 with AV1/H.264, or WebM with VP9) **[tested]** | No ffmpeg. Playwright 1.66 `page.screencast` can also write MP4 (AV1) natively. |
| MCP | **`@modelcontextprotocol/server` 2.5.0** (2026-12-08; v2 GA 2.0.0 on 2026-07-27), spec **2026-07-28**, stdio via `serveStdio` | v2 serves legacy 2025-xx clients by default. v1 `@modelcontextprotocol/sdk` 1.32.2 is legacy. |
| Skill | Agent Skills open standard (agentskills.io); ship `skills/age-anything/SKILL.md` + `.claude-plugin/` marketplace | Install paths: `npx skills add <owner>/age-anything`, `/plugin marketplace add`, `gh skill install`, `codex plugin marketplace add` |
| CI actions | `actions/checkout@v7` (v7.0.1), `actions/setup-node@v7` (v7.2.0), `github/codeql-action/upload-sarif@v4` (v4.39.6), `actions/upload-artifact@v7`, `actions/configure-pages@v6`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5`, `pnpm/action-setup@v6` | JavaScript actions must use `runs.using: node24` (Node 20 removed 2026-09-23) |
| Docs | **Astro Starlight 0.43.3** (2026-12-11) on Astro 7.5.1 | Built-in EN/JA/ZH UI strings, Pagefind search, GitHub Pages |
| Baselines | **axe-core 4.14.1** (2026-11-16); **Lighthouse 13.8.0** (2026-12-09) as an optional dependency, run via `port` against the Playwright browser **[tested]** | Lighthouse requires Node >= 22.19 and bundles axe-core 4.14.1 |
| SARIF | 2.1.0, one run per tool+category, `partialFingerprints.primaryLocationLineHash` | GitHub stopped merging same-category runs on 2025-07-22 |
| Badge | shields.io endpoint JSON `{schemaVersion:1,label,message,color?}` | |

---

## 1. Node.js

**Release lines.** Source: `nodejs/Release/schedule.json` and `nodejs.org/dist/index.json`, both fetched 2026-12-12.

| Line | Codename | Status on 2026-12-12 | Latest | Bundled npm | EOL |
|---|---|---|---|---|---|
| 26 | Lithium | **Active LTS** (LTS since 2026-10-28) | v26.15.0 (2026-12-07) | 11.21.3 | 2029-04-30 |
| 24 | Krypton | **Maintenance LTS** (since 2026-10-20) | v24.24.0 (2026-12-07) | 11.21.3 | 2028-04-30 |
| 22 | Jod | **Maintenance LTS** | v22.24.0 (2026-12-07) | 10.9.9 | **2027-04-30** |
| 20 | Iron | **EOL** (2026-04-30) | v20.20.2 | – | – |
| 27 | – | **Alpha** (v27.0.0-alpha.0.3.0, 2026-12-09) | – | 12.2.3 | 2030-04-30 |

- **New release model.** From Node 27 there is one major per year: a six-month alpha starting each October, `.0.0` in April, LTS in October. Versions are named after the year. Node 26 is the last release under the old odd/even model. Source: the nodejs.org blog post "Evolving the Node.js Release Schedule".
- **Type stripping.** The Node docs (v26.15.0) mark it **Stability 2 – Stable**. It became stable in v25.2.0 and v24.12.0, and has been on by default since v23.6.0 and **v22.18.0**; `--no-strip-types` turns it off.
  - Only erasable syntax works. Enums, namespaces with runtime code, parameter properties and import aliases throw `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`.
  - No `.tsx`, `tsconfig.json` is ignored, file extensions are mandatory, and `import type` is required.
  - `--experimental-transform-types` was **removed in v26.0.0**.
  - Node **refuses to strip `.ts` under `node_modules`**, so a published package must ship JavaScript.
- **Corepack** is no longer distributed starting with Node 25. Install pnpm with `pnpm/action-setup` or `npm i -g pnpm`.
- **npm 12** (around July 2026, bundled only with the Node 27 alpha so far) **blocks dependency install scripts by default** (`allowScripts`). The npm 11 docs say the same. pnpm 10+, Bun, Yarn Berry and Deno also block them. Consequences:
  - The CLI **must not rely on postinstall** (e.g. `ffmpeg-static`, `puppeteer`'s Chrome download).
  - It has to download the browser lazily at runtime.
- **Recommendation: `"engines": { "node": ">=22.19.0" }`.**
  - 22.18 gives default type stripping. 22.19 is Lighthouse 13's floor. Vitest 5 needs 22.12 and Puppeteer 26 needs 22.12.
  - Playwright 1.65+ tests only on Node 22, 24 and 26.
  - Plan to raise the floor to `>=24.11` after Node 22 reaches EOL on 2027-04-30.
  - Test on 22, 24 and 26 in CI.
  - Ship ESM-only JavaScript built by tsdown. Node can run `.ts` directly, but not from inside `node_modules`.

## 2. Packaging, tooling, tests

| Tool | Latest | Date | Status |
|---|---|---|---|
| tsdown | 0.23.10 | 2026-12-10 | Active; Rolldown-powered (rolldown 1.5.0). The official tsup successor, with a "Migrate from tsup" guide. Engines: `^22.18 \|\| ^24.11 \|\| >=26` |
| tsup | 9.0.0 | 2026-10-14 | **README warning: "This project is not actively maintained anymore. Please consider using tsdown."** |
| unbuild | 3.6.1 | 2025-08-15 | Quiet for 16 months; rejected |
| TypeScript | 7.0.2 (`latest`), 7.1.1-rc | 7.0 GA 2026-07-08 | Native Go port, about 10x faster. The programmatic API comes back in 7.1; until then, tools that need the API use TS 6 side by side |
| Plain `tsc` | – | – | Workable (`tsc` 7 is fast), but it doesn't bundle, so cold `npx` start is slower and it doesn't inline small dependencies |
| pnpm | 12.29.0 | 2026-12-09 | 12.0 released 2026-08-26 (11.0 on 2026-04-28). Blocks build scripts; supports `minimumReleaseAge` |
| npm | 12.2.3 | 2026-11-18 | Install scripts off by default |
| Bun | 1.4.5 (npm) | – | Fine for scripts, but don't make it a user requirement. Playwright 1.65 can run tests under Bun |
| Biome | 2.6.11 | 2026-12-12 | v2.4 (2026-02-10), v2.5 (2026-06-05, 500+ rules), v2.6 (2026-10-15: Markdown, YAML and SCSS formatting; JavaScript plugins in preview). One binary for lint and format |
| oxlint / oxfmt | 1.97.0 / 0.82.0 | 2026-12-07 | Very fast; the "type-aware linting with tsrs" post is dated 2026-11-17. oxfmt is still 0.x |
| ESLint | 10.17.0 | 2026-12-11 | 10.0 released 2026-02-06. Slower and more configuration; only worth it for a plugin we need |
| Vitest | 5.1.2 | 2026-11-25 | 5.0 released 2026-09-03: Node >= 22.12, Vite >= 6.4. Browser mode adds Trace View, strict locators and ARIA-tree errors. Provider is `@vitest/browser-playwright` 5.1.2 |
| fast-check | 4.11.0 | 2026-12-11 | Use with `@fast-check/vitest` 0.6.2 (`test.prop`) |
| Vite | 8.4.2 | 2026-12-08 | For the web demo |

**Recommendation.**
- Build with tsdown (`format: 'esm'`, `platform: 'node'`, `target: 'node22'`, shebang entry for `bin`, `dts` only for the library entry).
- Type-check with TypeScript 7 `tsc --noEmit`.
- Develop with pnpm 12.
- Lint and format with Biome 2.6.
- Test with Vitest 5, fast-check and Vitest browser mode on Playwright for the web demo.

**Rejected.**
- tsup: unmaintained.
- unbuild: stale.
- ESLint: no plugin we need justifies the config cost.
- oxfmt: pre-1.0.

## 3. Browser automation

**Playwright 1.66.0.**
- npm `playwright-core` 1.66.0 was published 2026-12-10. Its `browsers.json` pins Chromium and Chrome Headless Shell to **160.0.8195.19** (revision 1259), Firefox 162.0 and WebKit 27.2. Engines say `node >=20`, but the project tests only on 22, 24 and 26 since 1.65.
- **Notable 2025–2026 changes** (from the release notes):
  - **1.57**: moved to **Chrome for Testing**. Headed runs use CfT `chrome`; headless runs use **`chrome-headless-shell`**.
  - `page.accessibility` was removed in 1.57.
  - **Aria snapshots**: `locator.ariaSnapshot()` and `toMatchAriaSnapshot` were added in 1.49 and extended over time: `/children` and `/url` (1.52), `depth`/`mode` (1.59), page-level assertions and `boxes` (1.60), `ariaSnapshotJSON` (1.63), unrendered text excluded (1.65), a `[required]` marker (1.66).
  - **1.59**: `page.screencast` API, `browser.bind()`, CLI debugger and trace analysis for agents, `await using`.
  - **1.61**: video modes that match trace modes.
  - **1.62**: WebP screenshots, `AbortSignal` support.
  - **1.64**: VP9 video (previously VP8), `fps` option, WebMCP tools.
  - **1.65**: tests can run under Bun; Docker images moved to Node 26.
  - **1.66**: **`screencast.start({path:'x.mp4'})` records AV1 in MP4 using Chromium's built-in encoder, without ffmpeg**. Also new: `extension://` and `remote-debugging://` connections, `locateOnlyVisible`, and `npx playwright install chrome` on Linux arm64.
- **Channels.** `channel: 'chrome' | 'msedge' | 'chrome-beta' | …` uses the browser already installed on the machine, in new headless mode. `channel: 'chromium'` uses new headless with the Playwright-downloaded full Chromium.
- **Install commands.** `npx playwright install --only-shell` downloads only the headless shell; `--no-shell` skips it. `PLAYWRIGHT_BROWSERS_PATH` sets the cache location.
- **Download sizes [measured with HEAD requests to cdn.playwright.dev, CfT 160.0.8195.19].**

  | Download | Size |
  |---|---|
  | headless shell, linux64 | 137.5 MB |
  | headless shell, win64 | 132.2 MB |
  | headless shell, mac-arm64 | 107.6 MB |
  | full Chrome for Testing, linux64 | 216.2 MB |

  The unpacked headless shell is 291 MB on disk. The ffmpeg helper (2.2 MB) is downloaded too.
- **Playwright MCP**: `@playwright/mcp` 0.0.87 (2026-12-10). `@playwright/cli` 0.1.26 is the agent-oriented CLI.

**Recommended browser acquisition for `npx age-anything`.**
1. Try `chromium.launch({channel:'chrome'})`, then `{channel:'msedge'}`. Most Windows machines have Edge and most macOS machines have Chrome, so there is no download. Branded browsers run in new headless mode.
2. Try `chromium.launch()` with an already-cached headless shell (`PLAYWRIGHT_BROWSERS_PATH` or the default `ms-playwright` cache).
3. Otherwise, ask (or honor `--yes`/CI) and spawn `node <playwright-core>/cli.js install chromium-headless-shell`, about 105–137 MB. On Linux, if launch fails for missing system libraries, print the `npx playwright install-deps chromium` hint.
4. Also offer `--browser-path <exe>` (`executablePath`) and `--cdp <ws-url>`.

Depend on **`playwright-core`**, not `playwright`. It has no install hooks, which matters because npm 12 and pnpm block those anyway.

**Alternatives.**

| Option | Version / date | Why not primary |
|---|---|---|
| Puppeteer | 26.1.0, 2026-12-09; Node >= 22.12 | Good, and supports WebDriver BiDi for Firefox. Its Chrome download is a postinstall step, which npm 12 blocks. Playwright has better aria snapshots, screencast and multi-browser support. `@puppeteer/browsers` 3.3.2 could replace Playwright's downloader if needed. |
| WebDriver BiDi (raw, or WebdriverIO 10.2.0) | 2026-11-06 | Standards-based, but more plumbing for no gain here |
| Vibium | 26.11.16, 2026-11-17 | BiDi-based "browser automation for AI agents". Young, smaller ecosystem |
| agent-browser (Vercel) | 0.45.0, 2026-11-25 | A CLI and skill for agents to drive a browser, not a library to embed. #2 on the skills.sh leaderboard |
| Stagehand | 4.5.0, 2026-12-11 | LLM-driven, needs an API key, so it conflicts with the no-key requirement |
| Browser Use | PyPI 1.0.12; unofficial TS port 0.9.0 | Python, LLM-driven; same objection |
| chrome-devtools-mcp | 1.16.0 | An MCP server for agents, not a library |

## 4. Image and video in JavaScript

| Library | Version (date) | Verdict |
|---|---|---|
| **fast-png** | 8.0.0 (2025-12-18), deps: fflate, iobuffer | **Pick.** Pure TypeScript/JavaScript; decode and encode 8/16-bit and palette images; runs in Node and the browser demo. About 22M downloads/week |
| pngjs | 7.0.0 (2023-02-20) | Node streams and Buffer; not ideal in the browser; inactive |
| UPNG.js (`upng-js`) | 2.1.0 (2022) | Quantizing APNG encoder; stale |
| @jsquash/png | 3.1.1 (2025-05-20) | WASM; extra loading complexity |
| sharp | 0.35.6 (2026-11-28) | Native libvips, about 10 MB of prebuilt binaries. Violates "pure TS". Rejected |
| **gifenc** | 1.0.3 (2022-05-03), zero deps | **Pick** (or vendor it, about 9 KB). Fast quantize and palette with a simple API. Unmaintained but GIF89a is frozen |
| modern-gif | 2.1.0 (2026-04-16) | TypeScript, encoder and decoder, worker support. Backup option |
| **fft.js** | 4.0.4 (2022) | **Pick if an FFT is needed** (radix-4, power-of-two sizes). Otherwise use separable Gaussian blur or a box-blur cascade |
| ndarray-fft / webfft | 1.0.3 / 1.0.3 (2024) | Rejected: dependency weight (ndarray) and benchmark-oriented with little activity |
| ffmpeg-static | 5.3.0 (2025-11-14), ffmpeg b6.1.1 | **Rejected.** Downloads about 70 MB in **postinstall**, which npm 12 blocks by default. GPL/LGPL licensing questions |
| **Mediabunny** | 1.66.7 (2026-12-10); 1.0 released 2025-07-02; MPL-2.0; zero deps; about 70 kB gzip for all features | **Pick for muxing.** Reads and writes MP4, MOV, WebM, MKV, Ogg, TS, HLS and more. Video codecs: avc, hevc, vp8, vp9, av1. Uses WebCodecs or custom coders (`registerEncoder`). `@mediabunny/server` 1.66.7 adds Node encoding via node-av (native ffmpeg), which we skip |
| webgpu (Dawn node bindings) | 0.6.2 (2026-10-02), `dawn-gpu/node-webgpu` | Prebuilt for win32 x64/arm64, darwin-universal, linux x64/arm64; **51 MB tarball**. Too heavy as a hard dependency; at most an optional peer dependency |

**Video without ffmpeg [tested in this sandbox, Playwright 1.66 headless shell CfT 160 and Chrome for Testing 158].**
- `VideoEncoder` exists only in a **secure context**. It is *undefined* on `data:` URLs. Use `page.route('https://age-anything.invalid/**', …)` or `http://localhost`.
- `VideoEncoder.isConfigSupported` returned **true** for VP9 (`vp09.00.10.08`), **AV1** (`av01.0.04M.08`), **H.264** baseline and high (`avc1.42001f`, `avc1.640028`) and VP8, with both `prefer-software` and `no-preference`. HEVC returned false.
- A real encode of 10 frames at 320x240 succeeded for AV1 (907 B), VP9 (13.4 KB) and H.264 (3.9 KB).
- `page.screencast.start({path:'out.mp4'})` produced a valid ISO MP4 (AV1). `.webm` produced a valid WebM (VP9).
- **Recommendation.** Generate frames in TypeScript, push them into the page, then `VideoEncoder` → `EncodedVideoChunk`, then Mediabunny `Output` (`Mp4OutputFormat` with AV1 or H.264, or `WebmOutputFormat` with VP9) into a buffer. Mediabunny's muxer is pure TypeScript, so it can also run in Node on packets returned from the page.
  - Default to **MP4/H.264** where `isConfigSupported` is true, for the widest player compatibility, and fall back to AV1/MP4 or VP9/WebM.
  - Use Playwright `page.screencast` only for "record the page" features.
- **Caveat.** These results are from Linux only. On Windows and macOS, branded Chrome and Edge include H.264 through platform encoders, and the CfT headless shell includes the OpenH264 software encoder on Linux. Feature-detect at runtime.

**WebGPU [tested].**
- In headless shell 160 and Chrome 158 on this GPU-less Linux box, `navigator.gpu` exists but `requestAdapter()` returns **null** by default.
- With `--enable-unsafe-webgpu --use-angle=swiftshader --enable-features=Vulkan`, a (SwiftShader) adapter is returned.
- In Node, WebGPU needs the `webgpu` package (Dawn) and is not built in.
- **Recommendation.** Use a pure-TypeScript CPU path (typed arrays, optionally `worker_threads`) as the default and only required path. Treat WebGPU as an optional accelerator behind feature detection.

## 5. Agent Skills

**Specification** (agentskills.io/specification, fetched 2026-12-12; the standard originated at Anthropic and is open at github.com/agentskills/agentskills).
- **Layout:** `skill-name/SKILL.md` (required) plus optional `scripts/`, `references/` and `assets/`.
- **Frontmatter:**
  - `name` (required): 1–64 characters, `[a-z0-9-]`, no leading, trailing or double hyphen, **must equal the directory name**.
  - `description` (required): 1–1024 characters; say what the skill does and when to use it.
  - Optional: `license`, `compatibility` (at most 500 characters), `metadata` (string→string map), `allowed-tools` (space-separated, experimental).
- **Progressive disclosure:** name and description are about 100 tokens. Keep the body under 5,000 tokens and the file under 500 lines. Keep references one level deep.
- **Validation:** `skills-ref validate ./my-skill`.
- **Claude Code extras** (not portable): `when_to_use`, `argument-hint`, `arguments`, `disable-model-invocation`, `user-invocable`, `disallowed-tools`, `model`, `effort`, `context: fork`, `agent`, `hooks`, `paths`, `shell`. The listing truncates description plus `when_to_use` at 1,536 characters. Claude's docs warn that outside Claude Code only the six spec fields are allowed, and packaging fails with others. **Use only the six spec fields** for portability.

**Where agents load skills from.** Sources: the official docs for each product, plus `vercel-labs/skills` `docs/agents.md`.

| Agent | Project | User / global | Source |
|---|---|---|---|
| Claude Code | `.claude/skills/<name>/SKILL.md` (also nested and `--add-dir` locations) | `~/.claude/skills/` | code.claude.com/docs/en/skills. Plugins: `<plugin>/skills/` |
| OpenAI Codex | `.agents/skills` (walks from cwd up to the repo root) | `~/.agents/skills`; admin `/etc/codex/skills` | learn.chatgpt.com/docs/build-skills. Optional `agents/openai.yaml`. Built-in `$skill-installer` |
| GitHub Copilot (VS Code / CLI) | `.github/skills/` (also reads `.claude/skills`, `.agents/skills`) | `~/.copilot/skills/` | code.visualstudio.com agent-skills reference. Extra fields: `argument-hint`, `user-invocable`, `disable-model-invocation`, `context` |
| Gemini CLI | `.gemini/skills/` or `.agents/skills/` (the latter wins) | `~/.gemini/skills/` or `~/.agents/skills/` | geminicli.com/docs/cli/skills. **Note: Google replaced Gemini CLI with Antigravity CLI for unpaid and Google One users on 2026-06-18.** Antigravity uses `.agents/skills/` in the workspace and `~/.gemini/antigravity-cli/skills/` globally |
| Cursor, **renamed "Grok Build"** | `.agents/skills/` (also `.cursor/skills`) | `~/.cursor/skills/` | SpaceX acquired Cursor in Aug 2026 and renamed it Grok Build on 2026-11-30. cursor.com/docs redirects to docs.grok.com |
| OpenCode, Amp, Cline, Goose, Windsurf, Kiro, Roo… | mostly `.agents/skills/` | various | vercel-labs/skills docs/agents.md |

**De facto conventions.**
- `.agents/skills/` is the cross-agent project directory.
- Claude Code still uses `.claude/skills/`.
- Ship the canonical copy at `skills/age-anything/SKILL.md`, which both `npx skills` and plugin manifests discover.

**Installers (verified).**
- **`npx skills`** (npm `skills` 1.10.1, 2026-12-04, vercel-labs/skills) **exists [ran `--help`]**.
  - Commands: `add <owner/repo|url>` (`--skill`, `-a/--agent`, `-g`, `-y`), `use`, `remove`, `list`, `find`, `update`, `install` (from `skills-lock.json`), `init`, and `sync`, which copies skills from **node_modules** packages into agent directories.
  - Discovery covers the root `SKILL.md`, `skills/` (plus `.curated`, `.experimental` and `.system`), `.claude/skills/`, `.agents/skills/`, other agent directories, and skills declared in `.claude-plugin/marketplace.json` or `plugin.json`. Walks are three levels deep.
  - The skills.sh leaderboard shows 1.6M total installs; `find-skills` is #1 with 4.8M.
- **`gh skill install <repo> [skill[@version]] --agent claude-code --scope user`**: GitHub CLI 2.90.0+, announced 2026-04-16/17, in preview.
- **Claude Code**: `/plugin marketplace add owner/repo`, then `/plugin install <plugin>@<marketplace>`. The CLI forms are `claude plugin marketplace add …` and `claude plugin install …`.
- **Codex**: `codex plugin marketplace add owner/repo`, then `codex plugin add name@marketplace`.

**How the popular skill repos do it** (READMEs fetched 2026-12-12).

| Repo | Stars | Install methods |
|---|---|---|
| `anthropics/skills` | about 207k | `.claude-plugin/` marketplace `anthropic-agent-skills`; `/plugin install document-skills@anthropic-agent-skills`. `skills/`, `spec/` and `template/` directories |
| `nextlevelbuilder/ui-ux-pro-max-skill` | about 163k | Claude plugin marketplace; `gh skill install …`; own CLI `npx ui-ux-pro-max-cli init --ai claude` (Python scripts and CSV data) |
| `pbakaus/impeccable` | about 126k | Own CLI `npx impeccable install` (`--providers=claude,codex,cursor --scope=project\|global`); Claude plugin marketplace; VS Code extension; zip from impeccable.style. Commits a per-agent build to the repo |
| `Leonxlnx/taste-skill` | about 129k | **`npx skills add https://github.com/Leonxlnx/taste-skill --skill design-taste-frontend`**; Claude marketplace (`/plugin install taste-skill@taste-skill`); Codex marketplace; `install.sh`. Requires Node 22+ and Chrome/Edge/Chromium, which matches our case |

**Recommendation for age-anything.**
- Put `skills/age-anything/SKILL.md` (six spec fields only) plus `references/` and a thin `scripts/` wrapper that calls `npx -y age-anything@<pinned>` in the repo.
- Add `.claude-plugin/marketplace.json` and `plugin.json` that bundle the skill and the MCP server (`.mcp.json` → `npx -y age-anything mcp`).
- Add a `.codex-plugin`.
- Document `npx skills add <owner>/age-anything`, `/plugin marketplace add`, `gh skill install`, and a built-in `npx age-anything install-skill --agent …` fallback.

## 6. MCP

- **Specification: current revision is `2026-07-28`** (modelcontextprotocol.io/specification/versioning, fetched 2026-12-12). Changes since `2025-11-25`:
  - **Stateless**: no `initialize` handshake. Every request carries `_meta` `io.modelcontextprotocol/protocolVersion` and `clientCapabilities`.
  - A mandatory `server/discover` RPC.
  - Sessions and `Mcp-Session-Id` removed.
  - `subscriptions/listen` replaces GET/SSE and resource subscribe.
  - Multi round-trip requests (`resultType: "input_required"`). Every result has a required `resultType: "complete" | "input_required"`.
  - `ping` and `logging/setLevel` removed.
  - Roots, Sampling and Logging **deprecated**; HTTP+SSE transport deprecated.
  - Tasks moved to the extension `io.modelcontextprotocol/tasks`.
  - `inputSchema` and `outputSchema` may use any JSON Schema 2020-12 keyword; `structuredContent` may be any JSON value.
  - `ttlMs` and `cacheScope` added on list results.
  - Tools SHOULD be listed in deterministic order.
- **Tool results.** `content[]` items can be text, **`{type:"image", data:<base64>, mimeType:"image/png", annotations?}`**, audio, `resource_link` or an embedded `resource`. `structuredContent` should conform to `outputSchema`; also put the serialized JSON in a text block for backward compatibility. Use `isError: true` for errors the model can recover from.
- **Tool fields.** `name` (1–128 characters, `[A-Za-z0-9_.-]`), `title`, `description`, `icons`, `inputSchema`, `outputSchema`, `annotations` (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`; clients treat these as untrusted hints).
- **TypeScript SDK.**
  - **v2 is the stable line**: split packages `@modelcontextprotocol/server` and `@modelcontextprotocol/client` **2.5.0** (2026-12-08); 2.0.0 GA was 2026-07-27. Depends on zod ^4.2 and `@opentelemetry/api`; Node >= 20.
  - Adapters: `@modelcontextprotocol/node` 2.1.2, plus express, fastify and hono.
  - Single package `@modelcontextprotocol/sdk` **1.32.2** (2026-10-23) is v1/legacy. A codemod and migration guide exist.
  - v2 stdio: `import { McpServer } from '@modelcontextprotocol/server'; import { serveStdio } from '@modelcontextprotocol/server/stdio'; serveStdio(() => { const s = new McpServer({name, version}); s.registerTool(name, {title, description, inputSchema: z.object(...), outputSchema, annotations:{readOnlyHint:true}}, handler); return s; })`.
  - **Legacy clients** (2025-era `initialize`) are served by default (`legacy: 'serve'`).
  - For TS 6+ projects, add `"types": ["node"]`.
- **Transport.** **stdio** for local npx servers. Log only to stderr, because stdout is the protocol channel. Streamable HTTP is only for remote servers.
- **Recommendation.**
  - Use `@modelcontextprotocol/server@^2.5` + zod 4.6.7 + `serveStdio`.
  - Tools: `age_url` (returns a PNG image block plus `structuredContent` with scores and paths), `age_compare`, `list_presets`, all `readOnlyHint: true`, `openWorldHint: true` for URL fetching.
  - Return file paths through `resource_link` for large artifacts such as video and HTML.

**Registering the server.** Source: official docs fetched 2026-12-12.

| Client | How |
|---|---|
| Claude Code | `claude mcp add --transport stdio --scope user age-anything -- npx -y age-anything mcp`. Scopes: `local` (default, `~/.claude.json`), `project` (`.mcp.json`), `user`. Also `claude mcp add-json age-anything '{"command":"npx","args":["-y","age-anything","mcp"]}'`. `.mcp.json` shape: `{"mcpServers":{"age-anything":{"command":"npx","args":["-y","age-anything","mcp"]}}}` |
| Codex | `codex mcp add age-anything -- npx -y age-anything mcp`, or in `~/.codex/config.toml` (or a trusted `.codex/config.toml`): `[mcp_servers.age-anything]` with `command = "npx"` and `args = ["-y","age-anything","mcp"]`. Optional `env`, `env_vars`, `cwd` |
| Cursor / Grok Build | `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global): `{"mcpServers":{"age-anything":{"command":"npx","args":["-y","age-anything","mcp"]}}}`. `type: "stdio"` is optional/ambiguous in the docs |
| Gemini CLI | `gemini mcp add -s user age-anything npx -y age-anything mcp`, or `mcpServers` in `~/.gemini/settings.json` or `.gemini/settings.json`. Avoid underscores in server names. **Antigravity CLI** uses `mcp_config.json` (`~/.gemini/antigravity-cli/mcp_config.json`, workspace `.agents/mcp_config.json`) |
| VS Code Copilot | `.vscode/mcp.json` → `{"servers":{"age-anything":{"type":"stdio","command":"npx","args":["-y","age-anything","mcp"]}}}` (key is **`servers`**), or `code --add-mcp '{"name":"age-anything","type":"stdio","command":"npx","args":["-y","age-anything","mcp"]}'`. The Copilot-harness user file is `~/.copilot/mcp-config.json` with `mcpServers`, and workspace-root `.mcp.json` (experimental) |

**Claude Code plugin and marketplace format** (code.claude.com plugins reference and marketplace docs, fetched 2026-12-12).
- **`plugin.json`.** Lives at `.claude-plugin/plugin.json` and is optional. Only `name` (kebab-case) is required.
  - Optional fields: `displayName`, `version` (pins users), `description`, `author{name,email,url}`, `homepage`, `repository`, `license`, `keywords`, `skills` (adds to the default `skills/`), `commands`, `agents`, `hooks`, `mcpServers` (path, inline map, or `.mcpb` bundle), `lspServers`, `userConfig`, `engines.claude-code` (needs CC >= 2.1.323; older versions reject the key), `dependencies`.
  - Default layout: `skills/<name>/SKILL.md`, `commands/`, `agents/`, `hooks/hooks.json`, `.mcp.json`, `bin/`.
  - Variables: `${CLAUDE_PLUGIN_ROOT}`, `${CLAUDE_PLUGIN_DATA}`, `${CLAUDE_PROJECT_DIR}`.
  - Names starting with `claude-` or `anthropic-` are reserved.
  - Validate with `claude plugin validate . --strict`.
- **`marketplace.json`.** Lives at `.claude-plugin/marketplace.json` with required `name`, `owner{name}`, and `plugins[]`. Each entry has `name` and `source`: `"./path"`, `{source:"github",repo}`, `{source:"git-subdir",url,path}`, url, archive, npm or command. Keep the entry name equal to the `plugin.json` name.

## 7. CI and GitHub Actions

Tags were read via `git ls-remote` and `action.yml` was read from raw.githubusercontent on 2026-12-12.

| Action | Latest | Date | `runs.using` |
|---|---|---|---|
| actions/checkout | **v7** (v7.0.1) | v7.0.0 2026-06-18, v7.0.1 2026-07-20 | node24. Blocks fork-PR checkout for `pull_request_target` and `workflow_run` by default |
| actions/setup-node | **v7** (v7.2.0) | v7.0.0 2026-07-14, v7.2.0 2026-12-02 | node24. ESM. Auto-cache only for npm (since v6) |
| github/codeql-action/upload-sarif | **v4** (v4.39.6) | 2026-12-09 | node24. v3.39.6 still ships in parallel. CodeQL bundle 2.27.6 |
| actions/upload-artifact | v7 (v7.0.2) | – | node24 |
| actions/configure-pages / upload-pages-artifact / deploy-pages | v6 / v5 / v5 | – | node24 / composite / node24 |
| pnpm/action-setup | v6 (v6.1.1) | – | node24 |
| actions/cache | v6 (v6.1.0) | – | – |

- **Runners** (actions/runner-images README, 2026-12-12):
  - `ubuntu-latest` = **Ubuntu 26.04**; 24.04 and 22.04 plus `-arm` variants remain available.
  - `windows-latest` = **Windows Server 2025**; `windows-11-arm` is also available.
  - `macos-latest` = **macOS 26 arm64**; `macos-15` and `macos-26-intel` are also available.
- **Node 20 for actions.** Removed from runners on **2026-09-23**; Node 24 became the default on 2026-06-16. Allowed `runs.using` values per the docs are `node20` and `node24`; `node26` is **not** documented.
- **Writing our action.** Use a **composite action**:
  - `runs.using: composite`
  - a `actions/setup-node@v7` step with `node-version: 24`
  - `run: npx -y age-anything@${{ inputs.version }} …` with `shell: bash`
  - then optionally `github/codeql-action/upload-sarif@v4` with a unique `category`

  This avoids bundling a `dist/` and works on all three operating systems. If a JavaScript action is preferred, use `runs.using: node24` with an ncc/tsdown-bundled `dist/index.js`.
- **Test matrix:** `os: [ubuntu-latest, windows-latest, macos-latest]` × `node: [22, 24, 26]`.

## 8. Documentation site

| Option | Version | Date | i18n | GitHub Pages |
|---|---|---|---|---|
| **Astro Starlight** | 0.43.3 (needs Astro ^7.2.10; Astro 7.5.1, released 2026-12-11; Astro engines node >= 22.23.4) | 0.43.0 on 2026-11-13 | First-class: `locales: { root:{label:'English',lang:'en'}, ja:{label:'日本語',lang:'ja'}, 'zh-cn':{label:'简体中文',lang:'zh-CN'} }`. Built-in UI translations for ja and zh. Untranslated pages fall back to English with a notice. Pagefind search with translatable UI | Official Astro GitHub Pages guide; `site` + `base` |
| VitePress | 1.6.4 stable; **2.0.0-alpha.21** (2026-10-25), still alpha | – | Good locale support, but i18n UI strings are hand-written | Yes |
| Docusaurus | 3.10.2 (2026-07-10); 4.0 canary | – | Strong (Crowdin), but React and heavier | Yes |

**Recommendation.** Starlight 0.43.x. It is pre-1.0 by version number but mature, has the best built-in i18n for EN/JA/ZH, and offers islands for the interactive demo.
**Rejected.**
- VitePress 2: still alpha.
- Docusaurus: heavier, and its i18n workflow is more involved.

The zero-install web demo can be a Vite 8 static page embedded in the docs (`public/demo/`), using fast-png, gifenc and Canvas or WebCodecs in the browser.

## 9. Baselines: axe-core and Lighthouse

- **axe-core 4.14.1** (2026-11-16; 4.14.0 on 2026-10-05).
  - Usage: inject `axe.min.js` with `page.addScriptTag({ content })` and call `axe.run()`, or use `@axe-core/playwright` 4.14.1.
  - The MPL-2.0 license is fine to depend on.
- **Lighthouse 13.8.0** (2026-12-09).
  - Engines: Node >= 22.19. Bundles **axe-core 4.14.1**, `puppeteer-core` ^26.1 and chrome-launcher.
  - About 112 MB `node_modules` together with playwright-core.
  - **[tested]** Launch Playwright's headless shell with `args:['--remote-debugging-port=9333']`, then `lighthouse(url, {port:9333, onlyCategories:['accessibility'], output:'json'})`. That returned score 0.56 with 77 audit refs in about 4 s and flagged `button-name`, `color-contrast`, `image-alt` and `landmark-one-main`.
  - Lighthouse's own docs: with `port`, "Chrome is not launched for you".
  - `data:` URLs are rejected as invalid, so use http(s).
- **The Lighthouse accessibility category is a weighted subset of axe-core rules** (about 50–60 axe-backed audits plus manual ones; the same axe version). It is a coarser score than a raw axe run.
- **Recommendation.**
  - axe-core is a regular dependency, used for the "before vs. after aging" accessibility baseline.
  - Lighthouse is an **`optionalDependencies` or peer dependency** behind `--lighthouse`, run on the same Chromium through `port`, because of the install size.

## 10. SARIF 2.1.0 for GitHub code scanning

Source: docs.github.com "SARIF support for code scanning", fetched 2026-12-12.

- **Required.**
  - Top level: `$schema` (`https://json.schemastore.org/sarif-2.1.0.json`), `version: "2.1.0"` (the only version supported), `runs[]`.
  - Driver: `runs[].tool.driver.name`, plus `rules[]` with `id`, `shortDescription.text`, `fullDescription.text` and `help.text` (prefer `help.markdown`).
  - Results: `results[].message.text`, `locations[].physicalLocation.artifactLocation.uri` and `region` (`startLine`, …). Keep `ruleId` stable across runs.
  - Fingerprints: `partialFingerprints.primaryLocationLineHash`. `upload-sarif` computes it when absent, but it can't for non-source URIs, so set it ourselves (e.g. a hash of url, rule and selector).
- **Severity.** `properties.security-severity` ("0.1"–"10.0") only for rules tagged `security`. Otherwise use `defaultConfiguration.level` / `result.level` (`error`, `warning`, `note`).
- **Limits.** 10 MB gzipped, 20 runs per file, 25k results per run (top 5k shown), 1k locations per result.
- **2025 change.** Since **2025-07-22** GitHub **no longer combines multiple runs with the same tool and category** in one upload; such uploads fail. Use one run per tool and a distinct `category` input (or `runAutomationDetails.id`) per matrix leg.
- **Mapping.** For a URL-based scanner, set `artifactLocation.uri` to a repo-relative file when one is known (e.g. a page source). Otherwise use a stable pseudo path such as `pages/<host>/<path>.html` with `region.startLine: 1`. GitHub needs a file path to annotate; alerts on non-existent files still appear in the Security tab.

Minimal valid example:
```json
{
  "$schema": "https://json.schemastore.org/sarif-2.1.0.json",
  "version": "2.1.0",
  "runs": [{
    "tool": { "driver": { "name": "age-anything", "version": "1.0.0", "informationUri": "https://github.com/<owner>/age-anything",
      "rules": [{ "id": "AA001", "name": "TextIllegibleAt70",
        "shortDescription": { "text": "Text becomes illegible with age-related vision loss" },
        "fullDescription": { "text": "…" }, "help": { "text": "…", "markdown": "…" },
        "defaultConfiguration": { "level": "warning" } }] } },
    "automationDetails": { "id": "age-anything/ubuntu/" },
    "results": [{ "ruleId": "AA001", "level": "warning", "message": { "text": "…" },
      "locations": [{ "physicalLocation": { "artifactLocation": { "uri": "src/pages/index.html" }, "region": { "startLine": 1 } } }],
      "partialFingerprints": { "primaryLocationLineHash": "c0ffee…:1" } }]
  }]
}
```

## 11. shields.io endpoint badge

Source: shields.io/badges/endpoint-badge, fetched 2026-12-12.

- URL: `https://img.shields.io/endpoint?url=<percent-encoded JSON URL>`; also accepts `&style=`, `&cacheSeconds=` and other query parameters.
- JSON:
  - Required: `{"schemaVersion":1,"label":"age-ready","message":"72/100"}` (`label` may be `""`; `message` must be non-empty).
  - Optional: `color` (default `lightgrey`), `labelColor` (default `grey`), `isError`, `namedLogo`, `logoSvg`, `logoColor`, `logoSize` (`"auto"`), `style`.
  - `cacheSeconds` is a URL query parameter, not a JSON field.
- Host the JSON on GitHub Pages or a gist written by the action.

---

## Sources (all fetched 2026-12-12)

**Node.js**
- https://raw.githubusercontent.com/nodejs/Release/main/schedule.json
- https://nodejs.org/dist/index.json (v26.15.0, v24.24.0 and v22.24.0 dated 2026-12-07; v27.0.0-alpha.0.3.0 dated 2026-12-09)
- https://nodejs.org/api/typescript.html (doc version v26.15.0)
- https://nodejs.org/en/blog/announcements/evolving-the-nodejs-release-schedule
- https://socket.dev/blog/node-js-moves-to-annual-major-releases-starting-with-node-27
- https://nodejs.org/download/release/latest-v25.x/docs/api/corepack.html
- https://socket.dev/blog/node-js-tsc-votes-to-stop-distributing-corepack

**npm and pnpm**
- https://docs.npmjs.com/cli/v12/commands/npm-install-scripts
- https://docs.npmjs.com/cli/v11/commands/npm-install-scripts
- https://www.infoq.com/news/2026/08/npm-12-released/ (published 2026-08-14)
- https://github.blog/changelog/2026-06-09-upcoming-breaking-changes-for-npm-v12/
- https://pnpm.io/blog (12.29.0 dated 2026-12-09)

**Registry metadata.** npm registry via `npm view <pkg> version time` for all packages listed: tsdown, tsup, unbuild, typescript, pnpm, @biomejs/biome, oxlint, oxfmt, eslint, vitest, @vitest/browser-playwright, fast-check, @fast-check/vitest, playwright(-core), puppeteer, @puppeteer/browsers, @playwright/mcp, @playwright/cli, agent-browser, vibium, @browserbasehq/stagehand, browser-use, chrome-devtools-mcp, webdriverio, fast-png, pngjs, sharp, @jsquash/png, upng-js, gifenc, modern-gif, fft.js, ndarray-fft, webfft, mediabunny, @mediabunny/server, ffmpeg-static, webgpu, @modelcontextprotocol/sdk|server|client|core|node, zod, @astrojs/starlight, astro, vitepress, @docusaurus/core, axe-core, @axe-core/playwright, lighthouse, skills, vite, rolldown, fflate. Also https://api.npmjs.org/downloads (weekly downloads) and https://pypi.org/pypi/browser-use/json.

**Build, lint and test tools**
- https://tsdown.dev/guide/ (shows v0.23.10)
- tsup README via `npm view tsup readme`
- https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ (2026-07-08)
- https://vitest.dev/blog/ and https://vitest.dev/blog/vitest-5 (2026-09-03)
- https://biomejs.dev/blog/ (v2.6 on 2026-10-15, v2.5 on 2026-06-05, v2.4 on 2026-02-10)
- https://oxc.rs/blog/ (tsrs type-aware post, 2026-11-17)

**Playwright**
- https://playwright.dev/docs/release-notes (1.50–1.66)
- https://playwright.dev/docs/browsers
- https://playwright.dev/docs/api/class-screencast
- https://cdn.playwright.dev/builds/cft/160.0.8195.19/… (HEAD request for zip sizes)
- `playwright-core@1.66.0/browsers.json`

**Mediabunny and WebGPU**
- https://mediabunny.dev/
- https://mediabunny.dev/guide/supported-formats-and-codecs
- `webgpu` README via `npm view`, plus `npm pack` file list

**MCP**
- https://modelcontextprotocol.io/specification/versioning (current revision 2026-07-28)
- https://modelcontextprotocol.io/specification/2026-07-28/changelog
- https://modelcontextprotocol.io/specification/2026-07-28/server/tools
- https://ts.sdk.modelcontextprotocol.io/v2/serving/stdio
- https://ts.sdk.modelcontextprotocol.io/v2/servers/tools
- https://ts.sdk.modelcontextprotocol.io/v2/serving/legacy-clients
- `@modelcontextprotocol/server` README via `npm view`

**MCP client registration and Claude Code plugins**
- https://code.claude.com/docs/en/mcp
- https://code.claude.com/docs/en/skills
- https://code.claude.com/docs/en/plugins-reference
- https://code.claude.com/docs/en/plugin-marketplaces
- https://learn.chatgpt.com/docs/build-skills (redirected from developers.openai.com/codex/skills)
- https://learn.chatgpt.com/docs/extend/mcp?surface=cli (redirected from developers.openai.com/codex/mcp)
- https://geminicli.com/docs/cli/skills/ (last updated 2026-04-30)
- https://geminicli.com/docs/tools/mcp-server/
- https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/
- https://antigravity.google/docs/cli/gcli-migration.md
- https://docs.grok.com/build/agents-window/mcp (redirected from cursor.com/docs/context/mcp)
- https://thenextweb.com/news/grok-build-cursor-rename-spacexsi-agents-window (rename on 2026-11-30)
- https://code.visualstudio.com/docs/agents/reference/mcp-configuration
- https://code.visualstudio.com/docs/agents/reference/agent-skills-reference
- https://code.visualstudio.com/docs/copilot/customization/mcp-servers

**Agent Skills**
- https://agentskills.io/
- https://agentskills.io/specification
- https://agentskills.io/clients
- https://github.com/vercel-labs/skills
- https://raw.githubusercontent.com/vercel-labs/skills/main/docs/agents.md
- https://raw.githubusercontent.com/vercel-labs/skills/main/docs/creating-skills.md
- `npx skills@1.10.1 --help` (run locally)
- https://skills.sh/
- https://github.blog/changelog/2026-04-16-manage-agent-skills-with-github-cli/
- https://cli.github.com/manual/gh_skill_install
- https://github.com/anthropics/skills
- https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- https://github.com/pbakaus/impeccable
- https://github.com/Leonxlnx/taste-skill

**GitHub Actions**
- https://github.com/actions/checkout/releases
- https://github.com/actions/setup-node/releases
- https://github.com/github/codeql-action/releases
- `git ls-remote --tags` for checkout, setup-node, codeql-action, upload-artifact, upload-pages-artifact, deploy-pages, configure-pages, pnpm/action-setup and cache
- `action.yml` files from raw.githubusercontent.com
- https://github.com/actions/runner-images
- https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax
- https://blog.github.com/changelog/2026-09-24-node-20-is-no-longer-available-in-github-actions/ (dated 2026-09-23)

**Docs site**
- https://starlight.astro.build/guides/i18n/

**Lighthouse**
- https://github.com/GoogleChrome/lighthouse/blob/main/docs/readme.md

**SARIF**
- https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/sarif-support-for-code-scanning
- https://github.blog/changelog/2025-07-21-code-scanning-will-stop-combining-multiple-sarif-runs-uploaded-in-the-same-sarif-file/
- https://github.blog/changelog/2024-05-06-code-scanning-will-stop-combining-runs-from-a-single-upload/

**Badges**
- https://shields.io/badges/endpoint-badge

**Local experiments** (2026-12-12; Linux x64, Node 22.23.5, playwright-core 1.66.0, headless shell CfT 160.0.8195.19, google-chrome CfT 158.0.8127.88)
- VideoEncoder codec support and actual encodes
- `page.screencast` MP4 and WebM output
- WebGPU adapter availability with and without flags
- Lighthouse 13.8.0 via `port` against the Playwright-launched browser
- Scripts are in the session scratchpad and are not part of the repo
