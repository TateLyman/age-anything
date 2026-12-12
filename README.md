<div align="center">

# age-anything

**Experience any app as an 80-year-old. Then fix it.**

[English](README.md) · [日本語](README.ja.md) · [中文](README.zh.md)

<img src="docs/img/hero-clinic-age80.gif" width="560" alt="Side by side: a clinic booking page as you see it, and as an 80-year-old on a phone sees it. Faint text fades, small links blur together.">

<sub>Real output from `npx age-anything bench/agebench/cases/clinic/broken.html --device phone`. This is a test page we built with planted problems, not a real clinic.</sub>

</div>

> [!NOTE]
> **Pre-release.** age-anything is not on npm yet, so the `npx` commands below will work once it is published. Until then: `git clone`, `npm ci`, then `node src/cli.ts <url>`.

```bash
npx age-anything https://your-site.example
```

One command, with no account and no API key. Everything runs on your machine. You get:

- **A score out of 100**, broken down into seeing, pointing, understanding and hearing.
- **A ranked list of what to fix**, each with the evidence (measured contrast, predicted miss rate, visual size), the exact element, a crop of what the person sees, the fix, and the WCAG / JIS X 8341-3 clause.
- **Before/after images, a GIF and an MP4** you can drop into a PR or a slide.
- **An HTML report in English and Japanese**, plus `report.json`, `report.sarif` (GitHub code scanning) and an **Age-Ready badge**.

```text
Age 80 · Phone held at 32 cm
  36/100  Not ready   vision 30 · motor 8 · cognition 57 · hearing 85
  1. critical 12 controls are missed on 64%+ of taps — "Fri"
  2. serious  9 controls sit so close that neighbours get pressed by mistake — "Wed ↔ Phone"
  3. serious  4 text elements fail WCAG contrast — "By booking you agree to our terms…"
  4. serious  Pinch-zoom is disabled
  5. serious  Japanese/Chinese text is too small — "予約内容確認通知送信設定変更手続完了後に…"
     …and 10 more in the report
```

## Why this exists

By 2030, [1 in 6 people in the world will be aged 60 or over](https://www.who.int/news-room/fact-sheets/detail/ageing-and-health) (WHO). In Japan, [29.3 % of the population is already 65 or over](https://www.stat.go.jp/data/topics/topi1420.html) (Statistics Bureau, 2024). Most apps are built and tested by people in their twenties, on large bright screens, with perfect hands. Accessibility checkers catch missing alt text, but not the fact that your grey 13 px text simply disappears for an 80-year-old holding a phone at arm's length.

The usual fix is a blur filter. That is not what ageing looks like. Older eyes keep high-contrast text but lose faint text, and blues darken without the screen turning yellow. Taps land a few millimetres off, and choices take longer. age-anything simulates each of these from published measurements.

## What it simulates

Every parameter comes from a published study that we fetched and checked, and the validation tests reproduce a published result for each model. Full details are in **[SCIENCE.md](SCIENCE.md)**.

| | What happens | Model and source |
|---|---|---|
| 👁 Focus | Reading glasses focus at about 40 cm, so a monitor at 60 cm is slightly blurred | Hofstetter / Anderson 2014; blur geometry from Strasburger 2018 |
| 👁 Contrast | Faint, fine detail disappears while bold, dark text survives | Owsley 1983 data; neural loss after Mantiuk & Ramponi; Peli band-limited contrast |
| 👁 Glare | Light scatters inside the eye and veils dark areas | CIE 146:2002, checked against clinical norms |
| 👁 Lens | Blues darken and blue–yellow contrast drops; white stays white | Pokorny 1987, Werner & Schefrin 1993 |
| 👁 Colour | Weaker colour discrimination, especially blue–yellow | Shinomori 2016 |
| 👁 Pupil | A smaller pupil means less light on the retina | Watson & Yellott 2012 |
| ☀️ Situation | Sunlight on the screen, how far away the screen is | Chen 2018 reflectance; Bababekova 2011 phone distance |
| ✋ Touch | Where taps actually land; neighbours get hit | Fitted to Kobayashi 2011; Bi 2013; Jin 2007 |
| 🖱 Mouse | Small targets cost time; double-click and drag are hard | Jastrzembski & Charness 2007; Hollinworth & Hwang |
| 🧠 Understanding | Icons without words, jargon, things that move or time out, too many choices | Leung 2011; Hick–Hyman law, Sleimen-Malkoun 2013; WCAG |
| 👂 Hearing | Video without captions, audio that plays by itself | WCAG 1.2.2, 1.4.2 |

**What it is not:** a medical device, a diagnosis, or a replacement for testing with older people. It simulates a *typical healthy* person of that age, and real people vary a lot. Read [PROOF.md](PROOF.md) for exactly what has and has not been verified.

## Options

```bash
npx age-anything https://example.com                 # desktop, age 80
npx age-anything localhost:5173 --device phone       # your dev server, on a phone
npx age-anything https://example.com --age bands     # 65, 75 and 85
npx age-anything screenshot.png --device phone       # just a picture? vision only
npx age-anything https://example.com --light sunlight --glasses none
npx age-anything compare before/report.json after/report.json   # what did my fix change?
```

Run `npx age-anything --help` for everything else.

## Agent mode: let your AI agent *be* the 80-year-old

With an MCP server and an Agent Skill, your coding agent can **use** your app the way an older adult does:

- It sees only the degraded screen. Faint text arrives garbled, and text too small to read is missing.
- Its taps land where an older finger lands.
- Every action costs realistic time.
- It can hold only about three things in mind.

It writes down where it struggled, fixes your code, and runs the task again to prove the fix.

```bash
claude mcp add --transport stdio --scope user age-anything -- npx -y age-anything mcp
```

> Use the age-anything skill. Act as an 80-year-old on a phone and try to book an appointment at localhost:5173. Note each friction point, fix the causes, then run it again and show me before/after.

Setup for Codex, Grok Build, Antigravity and VS Code is in **[docs/agents.md](docs/agents.md)**.

## In CI: an Age-Ready check on every pull request

```yaml
- uses: TateLyman/age-anything@v0   # PLACEHOLDER tag: not released yet
  with:
    url: http://localhost:3000
    device: phone
    fail-under: 70
```

The action posts a comment on the PR with the score and the top findings, uploads the report, and optionally sends SARIF to code scanning. See [docs/examples/age-anything-pr.yml](docs/examples/age-anything-pr.yml).

## Japan first

- Reports in Japanese (`--lang ja`). Every rule and fix is written in both languages; a native-speaker review is in progress ([REVIEWS.md](REVIEWS.md)).
- Rules for Japanese text: minimum size for kanji, and dense runs of kanji without kana.
- Findings map to **JIS X 8341-3:2016** alongside WCAG 2.2, wherever a matching clause exists. JIS X 8341-3:2016 matches WCAG 2.0, so newer criteria such as 2.5.8 Target Size have no JIS equivalent.

## How we keep ourselves honest

- **[SCIENCE.md](SCIENCE.md)**: every number, its source, and how sure we are.
- **[PROOF.md](PROOF.md)**: every claim we make, with a test or recorded run you can repeat, and what is *not* proven yet.
- **[DECISIONS.md](DECISIONS.md)**: the judgement calls (default age, reading glasses, score weights) and why.
- **[STACK.md](STACK.md)**: what it is built with, as of December 2026.
- Every model has a validation test, and CI runs on Windows, macOS and Linux.

## Privacy

No telemetry and no accounts. age-anything loads the pages you point it at and writes the report to a local folder. The only other network traffic is a one-time download of a headless Chromium (about 100 MB, from Playwright's CDN), and only if you have no Chrome or Edge installed.

Two cases send data elsewhere, but only because you set them up:

- **The GitHub Action** uploads the report as a workflow artifact and, if enabled, sends SARIF to code scanning.
- **Agent mode** returns screenshots and page text to your AI agent, so they reach whichever model provider your agent uses.

How agent mode protects your machine from hostile pages: [docs/agents.md](docs/agents.md#safety-what-the-mcp-server-will-and-wont-do).

## License

[Apache-2.0](LICENSE). Why this license: [DECISIONS.md D-11](DECISIONS.md).

Made by [Tate Lyman](https://github.com/TateLyman).

<!-- PLACEHOLDER: one or two sentences, in Tate's own words, about why this project exists. -->
