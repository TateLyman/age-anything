# age-anything — PLAN

*Experience any app as an 80-year-old. Then fix it.*

Living document. Decisions are logged in [DECISIONS.md](DECISIONS.md); tool choices and their dated sources are in
[STACK.md](STACK.md); every model parameter and its source is in [SCIENCE.md](SCIENCE.md); evidence for every claim is in
[PROOF.md](PROOF.md).

## 1. What we are building

One npm package, `age-anything`, with four faces over one core:

| Face | Command | Who it serves |
|---|---|---|
| **Instant mode** | `npx age-anything <url\|screenshot>` | Designers and developers: score, findings, "you vs. at 85" media, HTML/JSON/SARIF |
| **Agent mode** | `npx age-anything mcp` + `skills/age-anything/SKILL.md` | Coding agents (Claude Code, Codex, Cursor/Grok Build, Copilot, Antigravity/Gemini): act *as* the older user, log friction, fix code, re-run |
| **Web demo** | static site (`web/`) | Anyone: drop a screenshot, see it at 65/75/85; runs fully in the browser |
| **Research** | `bench/`, `research-kit/`, `index/` | Tate's validation study, AgeBench, the Age-Readiness Index |

## 2. Architecture

```
            ┌────────────── capture (Playwright, any installed Chromium) ──────────────┐
 URL ──────►│ load → warm lazy content → watch motion 4 s → extract PageFacts → PNGs   │
            └───────────────┬───────────────────────────────┬──────────────────────────┘
 screenshot ────────────────┤                               │ PageFacts (DOM JSON)
                            ▼                               ▼
                 ┌─────────────────────┐        ┌──────────────────────────────┐
                 │ sim/  (pure TS,     │        │ audit/rules  vision · motor ·│
                 │ isomorphic, CPU)    │──────► │ cognition · hearing · JP     │
                 │ optics → retina →   │ aged   │ (measure in simulated pixels │
                 │ neural CSF          │ image  │  + DOM geometry)             │
                 └─────────────────────┘        └──────────────┬───────────────┘
                                                               ▼
                         report/  HTML (EN/JA) · JSON · SARIF · badge · PNG · GIF · MP4
                                                               ▲
            mcp/ (agent mode): observe = aged screenshot + perceivable text only;
            act = clicks perturbed by the motor model; budgets for time & memory
```

* **`src/sim/`** — the simulation engine. Pure TypeScript on `Float32Array`s, no native code, runs identically in Node and
  the browser (the web demo imports the same files). Deterministic, so golden-image tests are exact.
* **`src/science/`** — profiles (age bands 65/75/85, custom ages, opt-in conditions) and the citation registry. Every
  constant lives here with a citation key; nothing numeric is hidden in rule code.
* **`src/capture/`** — browser discovery (installed Chrome/Edge first, download a headless shell only as a last resort),
  page loading, DOM fact extraction (text runs, targets, listeners, media, hover-only CSS, self-moving regions).
* **`src/audit/`** — rules turn facts + simulated pixels into findings with evidence and standards mapping; scoring.
* **`src/report/`** — HTML report, JSON, SARIF 2.1.0, badge, media (the browser composes frames and encodes MP4 with
  WebCodecs + Mediabunny — no ffmpeg).
* **`src/mcp/`** — MCP server (SDK v2, stdio) exposing the simulated-person tools.

## 3. The simulation model (what "perceptually faithful" means here)

The output image is what a **young viewer** must see in order to receive the information the **older eye** receives.
Stages, in the order light travels:

1. **Situational light** — screen reflection of ambient light (sunlight) adds a uniform veil; everything is renormalised
   so white stays white (the eye adapts).
2. **Lens transmittance** — age-dependent ocular-media density by wavelength → a 3×3 linear-RGB matrix computed by
   integrating display primaries × lens transmittance × cone fundamentals, then **von Kries re-normalisation** (white
   stays white). Older adults do not see the world as yellow; what remains is darker blues and weaker blue–yellow
   contrast. *Not* a sepia tint.
3. **Intraocular straylight** — CIE disability-glare spread function with its age term, convolved via FFT on a reduced
   grid; the part already included in measured contrast sensitivity is subtracted so it is not counted twice.
4. **Defocus (presbyopia)** — accommodation amplitude by age vs. the vergence demand at the device's viewing distance,
   given the profile's correction (none / reading glasses / progressives). Blur-circle angle = pupil diameter × defocus.
   Pupil diameter from the unified age- and luminance-dependent formula. Uniform-disk PSF softened by a small Gaussian.
5. **Neural contrast sensitivity** — Peli's local band-limited contrast on a Laplacian pyramid; in each octave band and
   at each pixel, contrast is compared with the older observer's threshold. Sub-threshold contrast is removed;
   suprathreshold contrast is kept (contrast constancy). Luminance and two opponent colour channels are processed
   separately, so blue–yellow distinctions fade first.
6. **Opt-in conditions** — cataract, AMD, glaucoma, diabetic retinopathy as illustrative overlays, clearly labelled as
   such.

**Why not just blur?** A blur wrongly erases bold, large contrast and wrongly keeps faint, fine contrast. The band
model removes exactly what falls below threshold, so a thin grey caption vanishes while a big black heading stays crisp.
This is the central scientific claim, and it is what the ablations test.

Motor, cognition and hearing are modelled as **predictions** (miss probability for a target from endpoint scatter and
tremor; Fitts's-law time; reading time at older-adult reading speeds; working-memory load; ISO 7029 audibility). In
agent mode they become **perturbations** of the agent's actions and budgets.

## 4. What "best" means, component by component, and how we prove it

| Component | Best means | Proof |
|---|---|---|
| Vision model | Reproduces published age curves, not just looks plausible | Psychophysics-on-the-simulator tests: pass gratings through the pipeline and recover the CSF, lens density, accommodation and straylight curves; compare to published points within stated tolerance (PROOF.md, `test/validation/*`) |
| Findings | High precision *and* recall against known problems | AgeBench: controlled broken/fixed page pairs with labels; precision/recall with Wilson/bootstrap CIs; ablations remove one sim component at a time |
| Baselines | Honest comparison | axe-core and Lighthouse run on the same AgeBench pages; LLM-persona baseline in the study protocol |
| Instant mode | Works on a fresh machine with no key | CI on Windows, macOS, Linux runs `npx` against a local fixture site; performance budgets asserted |
| Report | Usable by an 85-year-old | Dogfood test: age-anything at 85 on its own report scores ≥ 90 with zero serious findings |
| Agent mode | Agent experiences the friction a real older user would | Scripted tasks on AgeBench pages: miss rates and time costs match the model; fix-loop demo with before/after |
| Japanese | Native quality | Native-Japanese review pass logged in REVIEWS.md; JP typography rules have JP fixtures |

Performance budgets (measured in `bench/perf`, laptop-class CPU, one thread):
simulate 1280×800 in **< 1.5 s**; full instant run on a typical page in **< 30 s** excluding page load.

## 5. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Science numbers mis-transcribed or unverifiable | Citation registry with verification level; numbers only from fetched full text/abstracts; validation tests reproduce source curves; unverifiable → marked and excluded from scoring |
| Double counting (CSF data already contains optics/straylight) | Explicit decomposition (neural CSF = measured CSF corrected for the optical stages we add) documented and ablated |
| Browser download on fresh machines | Prefer installed Chrome/Edge; Playwright headless shell download only as a last resort, with a message |
| Sites block automated clients | Identify honestly in the User-Agent; respect robots.txt in the Index runner; never spoof |
| False precision in the score | Coarse badge tiers; score method shown; weights calibrated later with study data |
| Over-claiming | No medical claims anywhere; limitations section on every report; placeholders labelled |
| Scope vs. deadlines | Milestones are independently launchable; ambition expands only after a milestone ships |

## 6. Milestones

* **M1 (Dec 22)** — instant mode end-to-end on URLs and screenshots; vision/motor/cognition/hearing rules; HTML/JSON/SARIF,
  side-by-side PNG/GIF/MP4; unit, property, golden and validation tests; CI green on three OSes.
* **M2 (Dec 30)** — MCP + Agent Skill with fix loop; Japanese rules and full JA report; AgeBench v0 with first numbers;
  research kit ready for the pilot.
* **M3 (Jan 4)** — README EN/JA/ZH, docs site, web demo, launch drafts, PROOF.md complete, review loops closed.
* **M4 (Jan 5–25)** — first Age-Readiness Index run (approved seed list), pilot-data analysis, paper draft from real data only.
