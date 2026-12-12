# HANDOFF: where work stopped, and how to resume

_Written 2026-12-12 when the session paused for a usage limit. The branch is `claude/nifty-mccarthy-r90gcd`, and every commit is pushed. Start here when you resume._

## State of the branch

- **HEAD works.** On HEAD, `tsc`, Biome, 77 unit and validation tests and 11 end-to-end tests all pass locally.
- **CI.** CI was green on all 3 OSes at `9f86387`. Check the newest run when resuming:
  ```bash
  gh api "repos/TateLyman/age-anything/actions/runs?branch=claude/nifty-mccarthy-r90gcd&per_page=3"
  ```
- **No background agents are running.** Nothing is uncommitted except what is saved in `handoff/`.

## Unfinished work saved as a patch

`handoff/wip-legibility-reference-conditions.patch` applies cleanly to HEAD:

```bash
git apply handoff/wip-legibility-reference-conditions.patch
```

**What it fixes** (`research/reviews/skeptical-hn.md` #1): the score ignored the simulated eye. With `--glasses none` or `--light sunlight`, the fixed clinic page still scored 100, because blur and glare that affect all text also blurred the black yardstick text, so they cancelled out.

**How it fixes it:** the yardstick (black text at the critical print size) is now simulated under the conditions the MNREAD norms were measured in: in focus with near correction, office light. `assessText` returns two numbers:

- `margin`: the **design** margin, under the reference conditions. It drives the existing "text is faint" rule.
- `situationalMargin`: the margin under the person's **actual** glasses, distance and light. Agent mode uses it for what the agent can read.

**Measured before the margin split** (age 80, AgeBench fixed pages):

| Page and conditions | Score |
|---|---|
| clinic, phone, readers, office | 100 |
| clinic, phone, **no glasses** | 78 (18 texts serious) ✔ |
| clinic, phone, **sunlight** | 78 ✔ |
| transit, desktop, readers | 88: **all 20 px black text flagged moderate** ✘ (0.33 D blur from readers at 60 cm) |
| transit, desktop, progressive | 100 |

The split was written to fix the ✘ row: situational blur should not be reported as "faint design".

**To finish:**
1. Apply the patch and run `node handoff/blurcheck.ts`. It prints the table above, and the desktop-readers row should no longer flag black text.
2. Add a new rule `text-situation`, in a new file `src/audit/rules/situation.ts`, registered in `rules/index.ts`.
   - It fires on texts whose `situationalMargin` is below 0.75 while `margin` is at least 0.75.
   - Make it **one** finding: "In this situation (no glasses / sunlight / reading glasses at 60 cm) text becomes hard to read".
   - The fix it gives: the smallest font size that survives, read off `legibility.curve`.
   - Severity: serious below 0.45, otherwise moderate. Confidence about 0.6. Bilingual text, citations `calabrese2016` and `strasburger2018`.
3. Run `node scripts/gen-rules-md.ts`, then the tests and AgeBench (`node bench/agebench/run.ts`). Update SCIENCE.md §2, DECISIONS.md D-7 (add the reference-condition yardstick), PROOF.md and LEARN.md Q15.

`handoff/blurcheck.ts` calls `auditUrl` on the fixed AgeBench pages with the combinations in the table above, and prints the score and findings.

## Reviews: status (log the results in REVIEWS.md, which is still empty)

All reviewers so far were **AI agents** (separate Claude instances), not human experts. REVIEWS.md, the README and PROOF.md must say so; see the honesty item below.

| Review | File | Status |
|---|---|---|
| Security | `research/reviews/security.md` | **#1–#4, #7, #8, #9, #10, #11 (partly) and #12 (docs) fixed** in `b571a7d`. **Still to do:** #5 terminal escape injection (strip control and ESC characters in the CLI summary); #6 Markdown injection in `summary.md` and PR comments (escape `[`, `]`, `<`, `!`, `@`, newlines, backticks in excerpts); #11 idle MCP session timeout; #12 strip query strings and credentials from URLs in reports, SARIF and the media caption; #13 validate page facts; #14 `--open` on Windows through `cmd.exe`. Check whether the report agent's commits `4f448eb` and `c753d77` already fixed #5 and #6. |
| A11y / UX / Japanese | `research/reviews/a11y-ux-ja.md` | The report agent was stopped mid-task after committing `3e7f34e` (score: untested domains, tier cap), `4f448eb` (bilingual report, summary and terminal) and `c753d77` (report tests). **Re-check each item A1–C10 against HEAD** and log which remain. Run the dogfood: audit a generated report with `--age 85 --device phone`; the target is ≥ 90 with no serious findings. |
| Skeptical HN reader | `research/reviews/skeptical-hn.md` | **#1 is in the patch above.** P0, still to do: #2 blank or canvas-only page gets "Age-Ready 100" (no tier or badge when too little was tested); #3 false positives (clipped, `sr-only` and off-screen text and 1×1 skip links in `src/capture/inpage.ts` visibility; inline links inside sentences, which WCAG 2.5.8 exempts, should be downgraded; logo and home links are not "icon-only"); #4 an older age can score better (score per rule as `conf × w_max × (1 + log2(Σw / w_max))`, which is monotone, plus a property test that score never rises with age); README overclaims (README:42 and :48, "science-grounded" in package.json and plugin.json); prior-art section (Chrome DevTools vision emulation, Stark, NoCoffee, the Cambridge simulator, Funkify, and the notes in `research/motor-cognition-hearing.md`); ethics paragraph on the disability-simulation critique (verify the Nario-Redmond et al. 2017 citation before citing it); fail CI and exit non-zero on HTTP 4xx/5xx, with a warning in `report.json`; lead the README with `git clone` until npm publish. |
| Vision science / gerontology | (none) | **Was stopped before writing anything. Re-run it** with the same brief: check every formula against its sources, units, the held-out CSF claim, extrapolations, SCIENCE.md accuracy. Write it to `research/reviews/vision-gerontology.md`. |
| Native Japanese reader | (none) | Not started. README.ja.md, consent.ja.md, tasks.ja.md, report strings. |

## Honesty items to settle with Tate (important)

1. **AI authorship.** Almost all code and docs were written by Claude Code (an AI coding agent), directed by Tate's brief, and every commit carries `Co-Authored-By: Claude`. SCIENCE.md says "we read the number ourselves", and REVIEWS.md calls the reviews "independent". Both need to state that the agent fetched and read the sources and that the reviewers were AI agents. A short "How this was built" section in the README is recommended. This matters for HN, and even more for the Tohoku and Waseda applications. Tate should write it in his own words. A placeholder for his personal note is at the end of README.md.
2. **LEARN.md** is there so Tate can explain every line. He should actually work through it before interviews.

## Remaining roadmap (brief milestones)

- **M2 (Dec 30):**
  - finish the items above;
  - opt-in eye conditions (cataract, AMD, glaucoma as blurred patches per Crabb 2013, diabetic retinopathy; NEI-based; notes in `research/vision.md` §12);
  - hearing simulation (ask Tate about ISO 7029 copyright first);
  - more AgeBench cases (v0 = 4 cases, 33/33 planted problems detected, 0 findings on fixed pages; see `bench/agebench/results.md`);
  - `research-kit/analysis/figures.ts`.
- **M3 (Jan 4):**
  - docs site (Starlight);
  - zero-install web demo (`web/`, using `src/sim` in the browser);
  - social preview images;
  - launch drafts for Show HN, Zenn (JA) and an X thread. **Tate posts these himself.**
  - close all reviews in REVIEWS.md; PROOF.md complete.
- **M4 (Jan 5–25):**
  - Age-Readiness Index runner: robots.txt, at least 10 s per host, no login. **Waits for Tate to approve `research/seed-list.csv`.** 7 sites returned 403 to our honest user agent, and マイナポータル is disallowed by robots.txt; both stay excluded.
  - pilot study: **needs a supervisor, ethics review and pre-registration first** (`research-kit/protocol.md` §9);
  - paper from real data only.

## Questions waiting for Tate

1. Approve, or edit, the Index seed list in `research/seed-list.csv`.
2. ISO 7029 (hearing thresholds by age) is copyrighted: buy it, use only published summaries, or skip audio simulation?
3. JIS S 0032 (Japanese minimum legible font size) is paywalled; only the public excerpt is used so far.
4. The figure "56 % of disaster deaths were 65+" is **unverified**. The verified figure is 65.8 % aged 60+ (2011 Tōhoku; 内閣府 白書 2012). Use the verified one.
5. When to: create the public repo (it exists: TateLyman/age-anything), publish to npm, and tag `v0`. All need Tate.
6. Who supervises the pilot study, and which ethics board?

## Resume commands

```bash
cd age-anything && npm ci
npx tsc --noEmit && npx biome check . && npx vitest run      # all green at HEAD
git apply handoff/wip-legibility-reference-conditions.patch  # continue the legibility fix
node bench/agebench/run.ts                                   # AgeBench numbers
```
