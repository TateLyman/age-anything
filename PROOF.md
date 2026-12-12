# PROOF.md: every claim, and how you can check it

This file lists everything the README, the website or the launch posts claim about age-anything. For each claim it gives how it was verified, the evidence you can re-run, and its limits. A claim that is not on this list should not be made in public.

**Status key:**

| Status | Meaning |
|---|---|
| ✅ verified | Checked by an automated test or a recorded run you can repeat. |
| 🟡 partial | Some evidence exists, but not enough to state the claim without the caveat. |
| ⏳ not yet | Planned. Do not claim it yet. |

Last updated 2026-12-12 (commit history is the authoritative log).

## A. The simulation

| # | Claim | Status | How it was verified | Evidence | Limitations |
|---|---|---|---|---|---|
| A1 | The pupil model reproduces Watson & Yellott's published check value | ✅ | Ours gives 3.338 mm against the published 3.34 mm (40 y, 28°, 100 cd/m²) | `test/validation/models.test.ts` "Pupil" | Population mean; real pupils vary by about ±1 mm |
| A2 | The lens model reproduces Pokorny et al. 1987 | ✅ | Density at 400 nm is 1.600 (32 y) and 1.936 (60 y); slopes +0.12/decade and +0.40/decade | same file, "Lens" | Defined to 80 y and extrapolated beyond. The template spectra came from a published implementation, not the 1987 paper |
| A3 | White stays white (no sepia cartoon) | ✅ | The adapted matrix maps white to white within 1e-6 | same file, "keeps white white" | Assumes full adaptation (Werner & Schefrin 1993) |
| A4 | Straylight matches clinical age norms | ✅ | log(s) at 7° is within 0.06 of the C-Quant norm at 25, 45, 65, 75 and 85 y | same file, "Straylight" | One angle checked. Iris pigmentation is fixed at 0.5 |
| A5 | Contrast sensitivity matches published ageing data | 🟡 | The 80s group, **held out** from the fit, has RMSE 0.161 log. The independent Yan 2017 16 cpd loss is within range | `test/validation/csf.test.ts`; `scripts/calibrate-csf.ts` | β was re-fitted on the 60s/70s groups of the same dataset. The young curve is fitted, not predicted. Only two out-of-sample checks so far |
| A6 | Colour discrimination follows Shinomori et al. 2016 | 🟡 | Thresholds reproduce the paper's regression (tritan 119.7 at 67.7 y, 243.0 at 80 y) | same file, "Colour" | **No end-to-end check** of the colour stage yet (a CCT-like stimulus through the full pipeline) |
| A7 | Touch misses match measured older-adult data | ✅ | The fitted model is within 4 points of Kobayashi 2011's 39 / 6.5 / 5.6 % | same file, "Touch" | Fitted on that same data, so this is a fit, not a prediction. Anchor age about 70; ages above 70 are extrapolated |
| A8 | Reading-size limits follow MNREAD norms | ✅ | CPS 0.08 / 0.21 / 0.34 logMAR at 23 / 68 / 81 y | same file, "Reading" | Norms measured with habitual near correction at 40 cm |
| A9 | "Perceptually faithful, not a cartoon blur" | 🟡 | A1–A6, plus the design choices in DECISIONS.md D-3 to D-5 | the above, plus the before/after images in any report | Whether older adults agree that the image looks like what they see has **not** been tested. The research kit includes a matching task for that |
| A10 | Works for Japanese text | 🟡 | CJK text sizes use the same visual-angle model. The kanji-density rule applies only when kana are present. The clinic case includes Japanese | `test/e2e/agebench-clinic.test.ts` | The JIS S 0032 Japanese legibility coefficients are not used yet (the standard is paywalled; the public excerpt is in research/guidelines.md) |

## B. The tool

| # | Claim | Status | How it was verified | Evidence | Limitations |
|---|---|---|---|---|---|
| B1 | `npx age-anything <url>` works with no account or API key | ✅ | Packed tarball installed into an empty folder and run against example.com: 8.5 s | `scripts/smoke.ts` runs the built CLI on each CI OS | Needs Chrome or Edge installed, or a one-time download of the headless shell (about 100 MB) |
| B2 | Works on Windows, macOS and Linux | ✅ | CI matrix: 3 OSes × Node 22/26 (plus 24 on Linux). Typecheck, lint, unit, e2e and the smoke test all pass | GitHub Actions run 49021530140 | CI uses hosted runners. Not yet tried on a real Windows 11 laptop |
| B3 | Performance: simulation under 15 s, full run under 90 s | ✅ | Budgets enforced in `scripts/smoke.ts` (measured about 0.8 s simulation and 10.5 s total on Linux CI) | the CI smoke step | Measured on one page; long pages are capped at 5000 px by default |
| B4 | Finds planted problems | ✅ | AgeBench clinic: the broken version scores 36, with every planted rule flagged. The fixed version scores 100 | `test/e2e/agebench-clinic.test.ts` | One case, designed by us. AgeBench v0 needs more cases and outside contributions |
| B5 | Outputs JSON, SARIF, HTML, badge, PNG, GIF and MP4 | ✅ | The smoke test checks that every file exists and validates SARIF and the bilingual HTML | `scripts/smoke.ts` | The MP4 needs WebCodecs in the browser; if it is missing, the tool falls back to GIF only and says so |
| B6 | Bilingual EN/JA reports | ✅ | Every rule has `en` and `ja` text; a test enforces it | `test/unit/audit.test.ts` "both languages" | Japanese text not yet reviewed by a native-speaking reviewer (see REVIEWS.md) |
| B7 | Nothing leaves your machine | 🟡 | The code makes no network calls except loading the pages you ask for (and the one-time browser download). The report has no external resources | a grep of `src/` for URLs (see REVIEWS.md security review) | An automated test that blocks all other hosts is ⏳ |
| B8 | Agent mode works over MCP | ✅ | An MCP client runs a full session: degraded view, scattered taps, simulated clock, limited memory | `test/e2e/mcp.test.ts` | Tested with the official SDK client only |
| B9 | Works in Claude Code, Codex, Grok Build, Antigravity and VS Code | 🟡 | Config snippets come from each host's official docs | `docs/agents.md` | Not run in each host. **Say "should work with", not "works with"**, until each is tried |
| B10 | GitHub Action with PR comments and a score gate | 🟡 | The composite action is written; its steps reuse the tested CLI | `action.yml` | Not run in a real workflow yet: it needs the package published to npm |

## C. Research claims

| # | Claim | Status | Notes |
|---|---|---|---|
| C1 | The simulator predicts problems older adults actually have better than a prompt-only LLM persona or axe-core/Lighthouse | ⏳ | This is the study's question. **Make no claim** until the data exists. |
| C2 | The score predicts task success | ⏳ | Same. |
| C3 | The Age-Readiness Index of US/JP public sites | ⏳ | Waits for seed-list approval and an honest crawl. |

## D. Things we must never say

- That this diagnoses, screens for or treats anything. It is not a medical device.
- That a high score means a site is accessible, or "WCAG compliant". Automated checks cannot establish conformance.
- Any star count, user count, testimonial or study result we do not have.
