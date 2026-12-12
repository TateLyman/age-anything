# SCIENCE.md: what age-anything simulates, and why we believe it

> This is a design and research tool, not a medical device. It simulates a
> **typical healthy** person of a given age, using published population data.
> Real people vary widely, and no simulation replaces testing with older adults.

Every number in the simulator is listed here, with its source, the exact value
used, its uncertainty, and how we verified the source. The machine-readable
registry is [`src/science/citations.ts`](src/science/citations.ts), and a test
checks that every rule cites only registered sources.

**Verification levels** (the `verified` field in the registry):

| Level | Meaning |
|---|---|
| `fulltext` | We read the number ourselves in the fetched full text. |
| `abstract` | The abstract or metadata supports the use. The number was read from a cited secondary source, named in the row. |
| `metadata` | We only confirmed the paper exists. It is cited as background and is **never** the source of a number. |
| `standard` | A standard or official guideline. |

Values marked **ASSUMPTION** are our own choices, with no published source. Each one is listed in [§9](#9-assumptions-register) and in [DECISIONS.md](DECISIONS.md).

The research notes behind this file, including rejected alternatives and every URL fetched, are in [`research/vision.md`](research/vision.md), [`research/motor-cognition-hearing.md`](research/motor-cognition-hearing.md) and [`research/guidelines.md`](research/guidelines.md). All were fetched on 2026-12-12.

---

## 0. Viewing geometry: why CSS pixels are not enough

The eye responds to visual angle, not to pixels. Each device profile records the physical size of one CSS pixel and the typical eye-to-screen distance (`src/science/devices.ts`):

| Device | mm per CSS px | Distance | Display white | Source / status |
|---|---|---|---|---|
| desktop (24″ 1080p, 100 %) | 0.2768 | 60 cm | 250 cd/m² | geometry of a 24″ 1920×1080 panel; distance and luminance are ASSUMPTION (typical office) |
| laptop | 0.2356 | 50 cm | 300 cd/m² | geometry of a 14″ 2560×1600 panel at 200 %; distance and luminance ASSUMPTION |
| phone (390 CSS px wide) | 0.166 | **32 cm** | 500 cd/m² | distance: Bababekova et al. 2011 mean 32.2 cm for web pages (abstract). The sample was not older adults. |
| tablet | 0.1924 | 40 cm | 500 cd/m² | geometry of a 10.9″ 264 ppi panel at 2×; distance and luminance ASSUMPTION |

`visual angle (arcmin) = 2·atan(size / 2·distance)` in minutes of arc. The simulation runs at the screenshot resolution in **pixels per degree** (phone: about 67 px/deg at 2× capture; desktop: about 38 px/deg).

## 1. Light path, in order

The vision pipeline (`src/sim/pipeline.ts`) applies the stages in the order that light travels. It works in linear light (IEC sRGB transfer function, `srgb`). The person **looking at** our output is assumed to be about 25 years old, so every physical stage simulates only the **difference** between the older eye and a 25-year-old eye. The viewer's own eye adds its own share.

### 1.1 Screen reflections (situational)

- **Model:** reflected luminance `A = R·E/π`. The rendered image becomes `(L + A)/(1 + A)` (relative to white).
- **Values:** phone surface reflectance R = 4.4 % (Chen et al. 2018, `fulltext`; "simple grade AR coating"). Illuminance E = office 500 lux, shade 10 000 lux, sun 100 000 lux (ASSUMPTION, typical values).
- **Why it matters:** reflections lower every contrast on the screen, so older eyes, which already have less contrast to spare, lose more.

### 1.2 Pupil

- **Model:** Watson & Yellott 2012 unified formula (`abstract`; formula read in three independent secondary sources, see `research/vision.md` §2).
- **Inputs:** adapting luminance (½ display white plus reflections, ASSUMPTION), field area (screen diagonal as a disc), age.
- **Reproduced result:** for a 40-year-old with a 28° field at 100 cd/m², we get **3.338 mm**. Strasburger et al. 2018 (Fig. 6 caption, `fulltext`) give **3.34 mm**. Test: `test/validation/models.test.ts`.
- **Uncertainty:** the formula's age term comes from Winn et al. 1994 (17–83 y). Individual spread is about ±1 mm (not modelled).

### 1.3 Lens yellowing (Pokorny, Smith & Lutze 1987)

- **Model:** `D(λ,A) = TL1(λ)·[1 + 0.02(A−32)] + TL2(λ)` for 20–60 y, and `TL1(λ)·[1.56 + 0.0667(A−60)] + TL2(λ)` above 60 (`abstract`). The TL1/TL2 templates were read from a published implementation and cross-checked against the abstract's slopes.
- **Implementation:** spectral. Display primaries are modelled as Gaussians fitted to sRGB chromaticities (r 638 nm, g 539.5 nm, b 443 nm, σ 30 nm, within Δxy ≤ 0.027). These are filtered by `10^−(D(A)−D(25))`, converted to cones (Stockman–Sharpe 2° fundamentals, CVRL), then **von Kries renormalised so that white stays white** (Werner & Schefrin 1993, `abstract`: the achromatic locus does not change with age, 11–78 y). The result is a 3×3 matrix applied to linear RGB.
- **Reproduced results:** density at 400 nm is 1.600 at 32 y and 1.936 at 60 y. Slopes are +0.12 per decade (20–60 y) and +0.40 per decade (above 60), exactly as in the abstract. The S-cone attenuation of white at 65 y is 0.50, against 0.496 in the derived table in `research/vision.md`.
- **Range:** the model is defined to 80 y. **Above 80 we extrapolate** the same line, and reports say so.
- **Not simulated:** a "sepia filter". People adapt to their own lens (Delahunt et al. 2004, abstract; see `research/vision.md` §1), so the honest result is darker, less saturated blues and weaker blue–yellow contrast, not a yellow tint.

### 1.4 Extra intraocular straylight (CIE 146:2002)

- **Model:** CIE General Disability Glare Equation, `PSF(θ,A,p) = 10/θ³ + (5/θ² + 0.1p/θ)·[1 + (A/62.5)⁴] + 0.0025p` sr⁻¹ (`standard`; equation read in Łabuz 2017 and Bará & Bao-Varela 2023). We apply only the age-dependent difference, `ΔPSF = (5/θ² + 0.1p/θ)·[(A/62.5)⁴ − (25/62.5)⁴]`, with pigmentation p = 0.5 (ASSUMPTION, mid-brown iris).
- **Implementation:** FFT convolution on a grid of about 0.2°, zero-padded, out to min(100°, screen diagonal), and normalised so a uniform screen gives the right veil. The screen is simulated one screenful at a time (`src/sim/tiles.ts`), because the eye never sees a whole web page at once.
- **Reproduced result:** the straylight parameter log(s) at 7° is within **0.06 log** of the clinical C-Quant age norm `log(s) = log10(7·(1+(A/65)⁴))` (Longhi Bitencourt et al. 2019, `fulltext`) at 25, 45, 65, 75 and 85 y.

### 1.5 Defocus (presbyopia at the real distance)

- **Accommodation amplitude:** `max(0, 18.5 − 0.30·age)` D, the Hofstetter average. Its status is `metadata`: the original was not fetched and the formula was read in a secondary source. We cross-checked it against Anderson & Stuebing 2014 (`fulltext`), whose objective amplitude is already about 0.3 D at 51–64 y. So at 65+ almost no accommodation is left, in both sources.
- **Correction:** default **reading glasses +2.50 D** (ASSUMPTION). Alternatives are `progressive` (best case, no defocus) and `none`.
- **Depth of focus:** ±0.5 D (ASSUMPTION; Anderson's subjective amplitude at 51–64 y is 0.48 D).
- **Blur:** blur-disk angle `b = 0.057·pupil(mm)·ΔD` degrees (Strasburger et al. 2018, `fulltext`), applied as a disc plus a small Gaussian (σ = 0.15·r) to round the edges.
- **Consequence:** with +2.5 D readers, a phone at 32 cm is sharp. A monitor at 60 cm is 0.33 D out of focus, a well-known complaint of people who wear reading glasses at the computer.

### 1.6 Neural contrast sensitivity (CSF)

- **Method:** Peli's local band-limited contrast (Peli 1990, `abstract`) on a Laplacian pyramid (Burt & Adelson 1983). It is computed separately for luminance and for two MacLeod–Boynton-like chromatic channels built from the cone fundamentals.
- **Young threshold:** `T = 1/CSF_young(f)`, a truncated log-parabola fitted to Owsley et al.'s 20s group (peak 234 at 3.15 cpd, FWHM 2.70 octaves, low-frequency truncation 0.94 log).
- **Older threshold:** Mantiuk & Ramponi's neural-loss form, `log10 ΔS = −β·log2(f + 0.75)·max(age − 24, 0)` (`fulltext`, author manuscript; journal venue not verified). Their own model has separate optical stages, as ours does, so we apply it on top of ours without double counting.
- **Contrast mapping:** subtractive, `|c_out| ≈ max(0, |c| − (T_old − T_young))` with a soft knee. Contrast near threshold disappears, while high contrast is kept almost unchanged. This follows contrast constancy (Georgeson & Sullivan 1975, `abstract`). A "hard" Peli-style threshold mode exists for ablation.
- **Calibration, honestly reported:** with the published β = 0.00195, our full simulator **under-predicts** high-frequency loss. Held-out 80s RMSE is 0.249 log. We re-fitted **β only**, end to end, on the 60s and 70s groups (`scripts/calibrate-csf.ts`), keeping the 80s group held out:

  | β | Training RMSE (60s, 70s) | Held-out 80s RMSE |
  |---|---|---|
  | 0.00195 (published) | 0.150 | 0.249 |
  | **0.0034 (ours)** | **0.108** | **0.161** |

- **Measured like a human observer:** `src/validation/psychophysics.ts` renders gratings and runs them through the whole simulator. It finds the contrast at which the output contrast reaches the young threshold, by bisection, and compares the recovered sensitivity with the data.
- **Independent check:** Yan et al. 2017 (`fulltext`) report about 0.37–0.43 log loss at 16 cpd for about 68-year-olds versus young adults. Our recovered loss falls inside that range ± 0.15 (test `csf.test.ts`).
- **Caveat:** the young curve and β were fitted to the same dataset family (Owsley 1983 via Shao et al. 2024's transcription). The 80s group and Yan 2017 are the only out-of-sample checks so far. The transcription is not monotonic with age at 1–4 cpd (50s > 40s), which likely reflects the original sampling.

### 1.7 Colour discrimination

- **Data:** Shinomori, Panorgias & Werner 2016 (`fulltext`). Cambridge Colour Test vector lengths by age along protan, deutan and tritan axes. Example: tritan 119.7 at 67.7 y and 243.0 at 80 y (×10⁻⁴ u′v′).
- **Implementation:** each axis threshold is converted into our l and s chromatic channels by changing one cone class around display white until the u′v′ shift equals the threshold. The ratio old/young then raises the chromatic thresholds in the CSF stage.
- **Status:** the inputs reproduce the paper's table exactly. An **end-to-end check** of the colour stage, simulating a CCT-like stimulus, is **future work** and listed in PROOF.md.

## 2. Legibility (rules `text-below-critical-print-size`, `text-legibility-loss`)

- **Critical print size (CPS):** the smallest print read at full speed. MNREAD norms (Calabrèse et al. 2016, `fulltext`; n = 645, 8–81 y, habitual near correction): **0.08 logMAR to 23 y → 0.21 at 68 → 0.34 at 81**. Maximum speed is 200 → 175 wpm at 81. Beyond 81 we extrapolate.
- **Size convention:** logMAR 0 = an x-height of 5 arcmin (MNREAD/Sloan M-units). We measure each text's real x-height with canvas text metrics.
- **The legibility yardstick (our method):** black-on-white reference text in the page's own body font is rendered on the same emulated device. It is simulated with the same parameters, and its retained contrast is read off by size (`src/capture/calibration.ts`). Black text at the CPS is, by definition, read at full speed. Page text is then compared with it:

  `margin = (colour contrast at the eye) × (share kept by text of this size) ÷ (the same for black text at the CPS)`

  The colour part passes the DOM colours through reflections and the lens. The spatial part (blur, straylight, CSF) is read from the reference text of the same size, which avoids pixel-measurement noise on individual elements. Pixels are used only when the background is an image or gradient (lower confidence).
- **Cut-points:** margin < 0.75 is moderate and < 0.45 is serious. These are **heuristics** chosen before validation, and the study protocol calibrates them (PROOF.md).

## 3. Pointing

### 3.1 Touch (rule `target-miss-rate`, agent-mode taps)

- **Model:** the finger lands at a bias-free 2-D Gaussian around the aim point (σ per axis), plus a lapse probability ε of slips that miss whatever the size.
- **Young anchor:** σ = 1.5 mm (Bi, Li & Zhai 2013, absolute finger precision, ages 18–45, `fulltext`). Young lapse 0.26 % (Findlater et al. 2013, touch error rate).
- **Older anchor:** **σ = 1.83 mm, ε = 3.1 %**, fitted by us to Kobayashi et al. 2011 (`fulltext`). Older adults' tap miss rates were 39 %, 6.5 % and 5.6 % at 4.7, 7.8 and 10.9 mm targets. The fit reproduces all three within 4 points. The participants' age was about 70, so this is the anchor age.
- **Between and beyond anchors:** linear in age between 30 and 70 y. **Above 70 we extrapolate linearly** (ASSUMPTION, flagged). At 80 that gives σ ≈ 1.91 mm and ε ≈ 3.8 %.
- **Neighbours (`target-crowding`):** the probability that an aim at one control lands inside another. Jin et al. 2007 (`fulltext`; 50–85 y) found 0 mm spacing the least accurate and least preferred, and recommend 3.17–12.7 mm (6.35 mm preferred).

### 3.2 Mouse

- **Why not a miss model:** with a mouse, people trade speed for accuracy. The only older-adult mouse error rate we could verify (4.18 %, Findlater et al. 2013) **pools** pointing with dragging, crossing and steering. A fixed scatter derived from it would overstate misses, so we **do not** predict a mouse miss rate.
- **What we use instead:** the WCAG 2.5.8 24 px minimum decides severity. Fitts's law with older-adult parameters estimates the time cost: slope **175 vs 100 ms/bit** (Jastrzembski & Charness 2007, `fulltext`) and an intercept rising to about +400 ms by 80 y (Sleimen-Malkoun et al. 2013b, `fulltext`; interpolated from 60 y, ASSUMPTION).
- **Agent mode:** click endpoints use σ = W/4.133 per axis. This is the ISO 9241-9 effective-width convention, giving about 4 % misses. It is consistent with the 4.18 % above.

### 3.3 Gestures

- **Double-click:** older adults' successful inter-click interval is 234 ms against 152 ms for younger adults, and 68 % of their errors come from the pointer moving between clicks (Hollinworth & Hwang, `fulltext`; year and venue not verified).
- **Long press:** tap contact 105–114 ms (SD 43–76) in older adults (Kobayashi 2011). This is used for a log-normal misfire probability against platform long-press thresholds.

## 4. Understanding (cognition)

| Quantity | Value | Source | Status |
|---|---|---|---|
| Choice reaction time | young 316.7 + 76.9·log₂N ms; old (78 ± 7 y) 396.5 + 134.9·log₂N ms; interpolated 30–78 y, held at 78+ | Sleimen-Malkoun, Temprado & Berton 2013a | `fulltext` |
| General slowing (Brinley slope) | about 1.5 lexical, about 2.0 non-lexical at 65–75 y; ×1.2 at 85 | Lima, Hale & Myerson 1991 | `abstract`; the 85 value is an ASSUMPTION |
| Working memory | young ≈ 4 chunks (Cowan 2001); 3.5 / 3 / 2.5 at 65 / 75 / 85 | informed by Jastrzembski & Charness 2007 (5.4 vs 7 items) and Hale et al. 2011 | age bands are an ASSUMPTION |
| Icon interpretation | unlabelled 38 % (older) vs 52 % (younger); labelled 71 % vs 86 % | Leung, McGrenere & Graf 2011 | `fulltext` |
| Task success, web | seniors 55.3 % vs 74.5 %; 43 % slower | Nielsen 2013 (NN/g) | `fulltext` (practitioner source) |

The jargon list (`src/audit/text.ts`), the choice-overload count and the kanji-density thresholds are **heuristics**, labelled as such in the rules and given low confidence (0.35–0.5).

## 5. Hearing

The v0.1 rules are standards checks: captions (WCAG 1.2.2) and autoplay audio (1.4.2). An audio simulation (age-related high-frequency loss) is planned. The candidate source is the ISO 7029 coefficient tables. They are copyright-restricted, so we will ask before including them.

## 6. Scoring (not science, a design choice)

`domain score = 100·exp(−P/25)`, where `P = Σ severity weight (10/5/2/0.5) × confidence × (1 + log₂ count)`. The overall score is a weighted mean: seeing .35, pointing .30, understanding .25, hearing .10. The rationale is in `src/audit/score.ts` and DECISIONS.md. Whether the score predicts real task success is a question the **validation study** answers. Until then the score is a prioritisation aid, not a measurement.

## 7. What we do not simulate

- **Individual variation.** Every parameter is a population mean.
- **Eye diseases.** Cataract, AMD, glaucoma and diabetic retinopathy are planned as **opt-in** conditions, based on NEI symptom descriptions and Crabb et al. 2013. Glaucoma will **not** be drawn as a black tunnel, which patients do not report.
- **Binocular effects, eye movements, peripheral vision, crowding, visual search.**
- **Dark adaptation, low light, flicker.**
- **Motivation, learning, anxiety, trust,** all of which matter a great deal in real older adults' use of technology.
- **Hand tremor** as a time series. Tremor is in the scatter (σ), not simulated as motion.

## 8. Reproducing the validation

```bash
npm ci
npx vitest run test/validation      # pupil, lens, straylight, defocus, colour, touch, reading, CSF
node scripts/calibrate-csf.ts       # re-runs the β fit and prints training/held-out RMSE
```

## 9. Assumptions register

| # | Assumption | Value | Why | How it will be tested |
|---|---|---|---|---|
| A1 | Reading glasses power | +2.50 D | most common add at 65+ | study questionnaire (glasses worn at the computer) |
| A2 | Depth of focus | ±0.5 D | Anderson 2014 subjective amplitude 0.48 D | sensitivity analysis |
| A3 | Adapting luminance | ½ display white + reflections | typical page mean | sensitivity analysis |
| A4 | Iris pigmentation | p = 0.5 | mid value | sensitivity analysis |
| A5 | Device distances and luminance (desktop, laptop, tablet) | see §0 | typical setups | study measures real distances |
| A6 | Touch extrapolation beyond 70 y | linear | no data found above about 70 | study tap data |
| A7 | Working-memory bands | 3.5 / 3 / 2.5 | literature direction, not values | agent-vs-human comparison |
| A8 | Slowing at 85 | ×1.2 over 75 | no 85+ data found | study timings |
| A9 | Legibility cut-points | 0.75 / 0.45 | flat-then-falling reading-vs-contrast curve | study (precision/recall vs observed difficulty) |
| A10 | Score weights and K | .35/.30/.25/.10, K = 25 | prioritisation | study (score vs task success) |
| A11 | Agent skim rate | 35 % of words read per new screen | people skim | agent-vs-human timing |
| A12 | Ambient illuminances | 500 / 10 000 / 100 000 lux | typical values | none needed (user-selectable) |
