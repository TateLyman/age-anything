# DECISIONS.md

Each entry records a choice, the alternatives we considered, and why we chose as we did. If a decision changes, the old entry stays and a new one supersedes it. Dates are when the decision was made.

---

### D-1 · Default age is 80, with bands 65 / 75 / 85 (2026-12-12)

- **Choice:** `npx age-anything <url>` simulates one 80-year-old. `--age bands` runs 65, 75 and 85.
- **Why 80:** our main datasets stop around 80–81: Pokorny lens density at 80, MNREAD CPS at 81, Owsley CSF in the 80s, Shinomori colour to 88. So 80 is the oldest age where most parameters are **interpolated**, not extrapolated. It is also the age in the tagline.
- **85:** we keep it because the oldest users matter most, but every 85 report carries an "extrapolated" warning (`EXTRAPOLATION_AGE = 81`).
- **Rejected:** a default of 65. That is the usual "older adult" cut-off, but it hides most of the effect, and the brief's tagline is 80.

### D-2 · The person wears reading glasses by default (2026-12-12)

- **Choice:** at 45 and over, the default correction is `readers` (+2.50 D). `--glasses none|progressive` are the alternatives.
- **Why:** almost everyone over 65 needs near correction to read at all. Simulating no glasses would exaggerate blur on phones and make the tool look like a cartoon. +2.50 D is the usual full add for presbyopia.
- **Consequence (documented, not hidden):** readers focus at about 40 cm, so a desktop screen at 60 cm is 0.33 D out of focus. Older adults who use the computer in reading glasses report exactly this. `--glasses progressive` gives the best case.
- **Open question:** what do older people actually wear at the computer? The study questionnaire asks.

### D-3 · Perception is simulated relative to a 25-year-old viewer (2026-12-12)

- **Choice:** physical stages (lens, straylight) apply only the difference between the older eye and a 25-year-old eye. The neural CSF loss is also applied relative to 25.
- **Why:** the person looking at our output already has their own young eye's lens and straylight. Applying the full older-eye effect would count the young share twice.
- **Limitation:** viewers older than 25 see a slightly stronger effect than intended. The report says "for a viewer with typical young-adult vision".

### D-4 · White stays white: no sepia filter (2026-12-12)

- **Choice:** von Kries re-adaptation after the lens filter.
- **Why:** Werner & Schefrin (1993) found the achromatic point does not change with age, and Delahunt et al. (2004) found people re-adapt after cataract surgery. A yellow tint is what most simulators show, and it is wrong: what is actually lost is blue–yellow contrast and the darkness of blues.

### D-5 · Contrast loss is subtractive, not divisive (2026-12-12)

- **Choice:** in each frequency band, contrast becomes `max(0, |c| − (T_old − T_young))` with a soft knee.
- **Why:** contrast constancy (Georgeson & Sullivan 1975). High-contrast text still looks high-contrast to older adults, and what disappears is near-threshold detail. Peli's divisive or hard-threshold variants make all text look washed out, which is the "cartoon blur" the brief warns against. The hard variant is kept for ablation.

### D-6 · The neural CSF slope is re-fitted, and we say so (2026-12-12)

- **Choice:** β = 0.0034 instead of Mantiuk & Ramponi's 0.00195.
- **Why:** with the published value, our end-to-end simulator under-predicts the high-frequency loss in the Owsley data. We re-fitted β only, on the 60s and 70s groups, and kept the 80s group held out (RMSE 0.249 → 0.161 log). Yan 2017 is an independent check, and it passes.
- **Why not more parameters:** one parameter fitted on two groups is honest. More parameters fitted on four groups would be curve-fitting.

### D-7 · Legibility uses a yardstick of black reference text (2026-12-12)

- **Choice:** compare each text with black-on-white text in the same font, on the same device, at the critical print size, run through the same simulation.
- **Why:** our first attempt (retained contrast measured from pixels) depended on screenshot resolution. On a 1× desktop it flagged near-black 18 px text, because readers at 60 cm blur everything a little, even at age 25. The yardstick cancels shared blur and font effects, and it defines "readable" by MNREAD's own definition: black print at the CPS is read at full speed.
- **Thresholds 0.75 / 0.45:** these are heuristics, chosen before validation. Reading speed is flat above a contrast "knee" and falls quickly below it. The research kit's analysis calibrates the thresholds.

### D-8 · Mouse targets: WCAG 24 px plus Fitts time, no miss rate (2026-12-12)

- **Choice:** desktop findings use the WCAG 2.5.8 24 px minimum for severity, and Fitts's law for the time cost. Touch findings use the Gaussian + lapse model.
- **Why:** with a mouse, people slow down instead of missing. The only older-adult mouse error rate we verified (Findlater 2013, 4.18 %) pools pointing with dragging and steering tasks. Our first model derived σ from it and predicted "34 % misses" on 23 px links, which nobody observes. Agent-mode clicks still scatter, using the ISO 9241-9 effective-width convention (σ = W/4.133).

### D-9 · CPU only; a GPU is not needed (2026-12-12)

- **Choice:** the whole pipeline is TypeScript on the CPU. The straylight FFT runs on a 0.2° grid.
- **Why:** it takes about 0.8 s per phone screen on a CI runner, so a GPU would save under a second. WebGPU in headless Chromium is not available on every CI runner, and the brief says "never require one". We will revisit if video (many frames) becomes slow.

### D-10 · Score: 100·exp(−P/25) per domain, weighted .35/.30/.25/.10 (2026-12-12)

- **Choice:** see `src/audit/score.ts`. One critical finding gives 67, one serious 82, one moderate 92, one minor 98. `log2(count)` stops 40 tiny links from counting 40 times, because they usually share one fix.
- **Weights:** vision and motor problems dominate older adults' failures in the usability literature (e.g. Nielsen 2013; Kobayashi 2011). Cognition matters but our rules for it are weaker heuristics. Hearing only matters on pages with media.
- **These are design choices, not science.** SCIENCE.md §6 says so, and the validation study tests whether the score predicts task success.

### D-11 · License: Apache-2.0 (2026-12-12)

- **Rejected:** MIT. It is equally permissive, but has no patent grant and no NOTICE mechanism.
- **Rejected:** GPL or AGPL. They would keep companies, the very people who most need to fix their apps, from embedding the tool in CI.
- **Why Apache-2.0:**
  - It is permissive, so any company or government can use and embed age-anything, including in commercial CI.
  - It includes an **explicit patent grant**, which matters for a tool that implements published methods.
  - Its **NOTICE** file is the right place for attribution to CVRL (cone fundamentals) and for the "no medical claims" statement.
  - It is widely accepted in Japanese corporate open-source policies.

### D-12 · npm, not pnpm (2026-12-12)

- **Choice:** npm with `package-lock.json`.
- **Why:** research/stack.md recommended pnpm 12. But contributors (and the author on Windows) already have npm, and the project has six runtime dependencies, so pnpm's speed and strictness bring little. We may revisit.

### D-13 · Honest crawling (2026-12-12)

- **Choice:** the user agent is a real Chrome UA plus `age-anything/0.1 (+repo URL)`. The phone profile swaps in an Android platform token so sites serve their phone layout, but the tool always identifies itself.
- **Index runner rules** (the runner is not built yet; these become tests when it is):
  - respect robots.txt;
  - do one page at a time, at least 10 s apart per host;
  - never log in, never submit forms;
  - skip a site that refuses us. We do not work around a 403.
- **Consequence:** 7 of the candidate seed sites returned 403 to the honest UA, and マイナポータル disallows crawling in robots.txt. They stay out of the Index. The first run waits for the author to approve the seed list.

### D-14 · Full pages are simulated one screen at a time (2026-12-12)

- **Choice:** `simulateTiled` cuts the page into viewport-height tiles with cross-faded overlaps.
- **Why:** straylight spreads light over tens of degrees. Simulating a 5000 px page in one go would scatter light from content the eye never sees at the same time. One screen is what the eye actually sees.

### D-15 · The agent sees text, garbled by the simulation (2026-12-12)

- **Choice:** `age_observe` returns the visible text, with readability decided by the legibility model:
  - "hard" text is deterministically garbled with ▒;
  - unreadable text is omitted;
  - icon-only controls appear as "[icon without words]".

  It also returns the simulated screenshot.
- **Why:** a vision-language model given only a blurred screenshot might "read" blurred text better than an 80-year-old can, or worse. The text channel makes the agent's limits match the model's predictions, so its experience is reproducible. Hidden ARIA labels are not shown, because a sighted older adult cannot see them either.

### D-16 · Default touch target advice excludes lapses (2026-12-12)

- **Choice:** "make it at least N mm" uses `minSizeForMissRate(5 %, σ, 0)`.
- **Why:** the lapse term (about 3–4 % at 70–80) does not depend on size. No size can push the miss rate below it, so including it would recommend absurd sizes.

### D-17 · No medical claims, no telemetry (2026-12-12)

- **Choice:** every report, the README and the NOTICE say this is a design and research tool that simulates a typical healthy person, not a diagnosis. Nothing is sent anywhere. There is no analytics and no update check. The only network traffic is loading the pages you ask for.

### D-18 · Domains with nothing to check are "not checked", not 100 (2026-12-12)

- **Choice:** a domain is *not tested* when the page gives its rules nothing to examine: hearing with no audio or video, pointing with no controls, seeing or understanding with no text or controls (`testedDomains` in `src/audit/score.ts`). A domain with any finding always counts as tested. An untested domain keeps a domain score of 100 in `report.json` (nothing was found), is listed in `score.notTested`, is shown as "Not checked" in every report, and is left out of the overall score. The remaining weights are renormalised so they still sum to 1. If nothing at all was tested, the overall score is 100 and every domain is listed.
- **Why:** an independent review (research/reviews/a11y-ux-ja.md, B3) found "Hearing 100 · 0 issues" on pages with no media. This looked like a tested, perfect result and raised the overall score by up to 10 points for simply having no video.
- **Trade-off:** pages with and without media are now scored over different domain sets, so the overall score of a page can move when a video is added even if the video is perfect. We accept this, because the alternative rewards absence. With the tested set fixed, adding a finding still never raises the score (property-tested).

### D-19 · The tier word is capped by the worst finding (2026-12-12)

- **Choice:** any critical finding caps the tier at "Needs work"; any serious finding caps it at "Mostly ready". The number is unchanged. Badges, the HTML report, summary.md and the terminal all use `tierFor(score, worstSeverity)` in `src/report/badge.ts`.
- **Why:** the review (B4) found a page scored 87 "Age-Ready" while it had a critical finding (38 % of taps miss one link). Because the score is a mean over domains and `log2(count)` dampens repeats, one severe barrier can hide behind a high number. The tier word is what people repeat, so it must never contradict the findings.
