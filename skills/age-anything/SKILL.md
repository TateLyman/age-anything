---
name: age-anything
description: Test and fix a web app for older adults. Simulates how a typical 65-, 75- or 85-year-old sees, points, reads and decides (science-based, not a blur filter), finds what blocks them, fixes the source code, and proves the fix with a before/after re-run. Use when asked to make a UI senior-friendly, age-friendly, accessible for older people, 高齢者対応 / シニア向け, or to "experience the app as an 80-year-old".
license: Apache-2.0
compatibility: Needs Node.js 22.19+ and Chrome, Edge or Chromium (downloaded automatically if missing). Uses the age-anything MCP server (npx -y age-anything mcp) when available, otherwise the CLI (npx -y age-anything).
metadata:
  homepage: https://github.com/TateLyman/age-anything
  version: "0.1.0"
---

# age-anything: experience the app as an older adult, then fix it

You are testing a user interface **as a specific older person** and then fixing
what got in their way. This is a design tool, not a medical one: never make
medical claims about real people.

## 0. Decide what to test

- Find the page: a running dev server (look for `npm run dev`, `vite`, `next dev`
  in package.json and start it if it is not running), a deployed URL, or a built
  HTML file.
- Pick the person: default **age 80, phone** for consumer apps, **desktop** for
  back-office tools. Test the 85 band too if the audience is very old.
- Pick 1–3 real tasks in the user's own words ("Book a flu shot for Tuesday").

## 1. Instant audit (baseline)

With the MCP tools: call `age_audit` with the URL, age and device.
Without MCP: run `npx -y age-anything <url> --age 80 --device phone --out age-report/before --no-media`.

Read the findings. Each one has a measured value, a threshold, the standard
(WCAG 2.2 / JIS X 8341-3) and a concrete fix. Keep `age-report/before/report.json`.

## 2. Use it as the person (agent mode, MCP only)

Call `age_session_start` with the URL, the task, age and device. From then on:

- **Only trust what the tool shows you.** Text marked `[unreadable]` or with `▒`
  is what the person cannot read. Do not guess hidden text from the DOM or source.
- Act only with `age_act` using control numbers. Your taps are scattered the way
  an older person's are; read the result line to see where you actually landed.
- Your memory is small. Use `age_remember` for what the person would keep in
  mind (e.g. an appointment time). Forgotten notes are gone.
- Every time something is hard — could not read, missed a button, did not
  understand a word, too slow — call `age_note_friction` with one plain sentence.
- When the task is done, impossible, or time runs out, call `age_session_end`
  with `success` true or false.

Do not "push through" like a power user. If the person would give up or get
confused, record that and stop.

## 3. Fix the source

Fix the causes, smallest change first, in the project's own code style:

| Finding | Typical fix |
|---|---|
| text-below-critical-print-size, cjk-text-size | raise the base font size (≥ 16 px; 18–20 px for older audiences); use `rem` |
| text-legibility-loss, contrast-minimum | darker text (≥ 7:1), regular/bold weight, no text on images |
| target-miss-rate, target-crowding | min 44×44 px hit area (padding counts), ≥ 8 px gaps |
| icon-only-controls | add a visible word next to the icon |
| placeholder-as-label | add a visible `<label>` |
| auto-moving-content, time-limit | stop auto-advance; add pause; remove meta refresh |
| zoom-blocked | remove `user-scalable=no` / `maximum-scale` |
| demanding-gestures | add buttons as alternatives to drag/long-press/double-click |
| media-captions | add captions |

Never fix by hiding content, by making text smaller elsewhere, or by gaming a
measurement (for example, enlarging an invisible hit area that overlaps others).

## 4. Prove it

Re-run step 1 into `age-report/after`, then call `age_compare` (or
`npx -y age-anything compare age-report/before/report.json age-report/after/report.json`).
Re-run the agent-mode task if you did one. Report to the user:

1. score before → after, per domain;
2. what you changed (files) and which findings each change resolved;
3. what is still open and why (some need design decisions);
4. the session result before/after (success, simulated time, misses).

Paste the comparison Markdown into the PR description when there is a PR.

See `references/rules.md` for every rule and its evidence.
