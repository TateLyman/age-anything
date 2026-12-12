# LEARN.md: age-anything from first principles

This guide is written for a high-school senior who knows algebra, a little trigonometry and a little programming. By the end you should be able to explain every part of age-anything, line by line, and answer the interview questions in [Part 3](#part-3-30-interview-questions).

Code pointers use `file → function` rather than line numbers, because line numbers change. Open the file and search for the function name.

---

## Part 1: The ideas you need

### 1.1 The eye measures angles, not pixels

A letter 3 mm tall is easy to read at 30 cm and impossible at 30 m. What matters is how big it looks: its **visual angle**.

```
angle = 2 · atan( size / (2 · distance) )
```

For small angles this is close to `size / distance` in radians. We usually express it in **degrees** or **arcminutes** (1° = 60 arcmin). A typical lowercase letter in a book (x-height about 1.5 mm), read at 40 cm, is about 13 arcmin tall.

On a screen, size is measured in CSS pixels, so we need two facts about the device:

- how many millimetres one CSS pixel is;
- how far away the eye is.

A phone at 32 cm and a monitor at 60 cm turn the same "16 px" into very different angles.

→ `src/science/devices.ts → cssPxToArcmin()`, `pixelsPerDegree()`

### 1.2 Light is linear, pixel numbers are not

A pixel value of 128 is not half as bright as 255; it is about 22 % as bright. Screens use the **sRGB** curve so that 256 levels cover dark tones finely. Physics such as blur and scattering adds up light, so it must work in **linear light**. We convert in, do the physics, and convert back.

→ `src/sim/image.ts → srgbToLinear()`, `linearToSrgb()`

### 1.3 Contrast

Contrast is how different two things are compared with how bright they are overall. For text we use **Michelson contrast**:

```
C = (L_max − L_min) / (L_max + L_min)
```

Black on white gives C = 1. Grey #777 on white gives about 0.6.

WCAG instead uses a **contrast ratio**, `(L1 + 0.05)/(L2 + 0.05)`, where 4.5:1 is the usual minimum. Both describe the same idea on different scales.

→ `src/audit/legibility.ts → michelsonAtEye()`

### 1.4 Spatial frequency: what "fine detail" means

Any image can be built by adding up stripes (sine waves) of different widths. Narrow stripes are **high spatial frequency**, measured in **cycles per degree (cpd)**. The thin strokes of small text are high frequency, and a big solid button is low frequency.

### 1.5 The contrast sensitivity function (CSF)

For each stripe width there is a faintest contrast you can still see, called your **threshold**. Sensitivity is 1/threshold. Plotted against frequency it forms an upside-down U that peaks around 3 cpd. This is the **CSF**.

With age, the curve drops, especially at high frequencies. That is why older adults can read bold black text but lose thin grey text.

→ `src/science/vision.ts → csfYoung()`, `csfNeural()`

### 1.6 Splitting an image into frequency bands: the Laplacian pyramid

To apply the CSF to a picture, we split the picture into bands, one octave each (each band twice as coarse as the last).

1. Blur and shrink the image to half size.
2. Expand it back to full size and subtract it from the original. The difference is the finest band.
3. Repeat on the shrunk image.

Adding the bands back together reproduces the original exactly; a property test checks this.

→ `src/sim/pyramid.ts → buildPyramid()`, `collapsePyramid()`; test `test/pyramid.test.ts`

### 1.7 Local contrast and the subtractive rule

In each band, local contrast is the band value divided by the local mean brightness (Peli 1990). If that contrast is below the older eye's threshold but above the young eye's, the older person loses it.

We **subtract** the extra threshold rather than dividing everything down: `|c| → max(0, |c| − (T_old − T_young))`. Faint detail vanishes, while strong detail keeps nearly its full contrast. That matches how people describe it, an effect called contrast constancy.

→ `src/sim/pipeline.ts → mapContrast()`

### 1.8 Convolution, blur and the FFT

**Blur is convolution**: every output pixel is a weighted average of nearby input pixels, where the weights form the **kernel**.

- **Defocus.** An out-of-focus point becomes a small disc, so the kernel is a disc.
- **Straylight** is light scattered inside the eye. It spreads over tens of degrees, so its kernel is enormous.

Convolving with a huge kernel directly is slow. The **FFT** (Fast Fourier Transform) turns convolution into multiplication, so the cost no longer depends on kernel size. We compute the smooth straylight veil on a coarse grid of about 0.2° per pixel, which is small enough to be fast.

→ `src/sim/filters.ts → diskBlur()`, `src/sim/fft.ts → makeRadialConvolver()`

### 1.9 Optics of the ageing eye, in four sentences

1. The **lens** yellows, so it absorbs more blue light (Pokorny 1987).
2. The **pupil** gets smaller, so less light reaches the retina (Watson & Yellott 2012).
3. The eye **cannot refocus** for near objects any more (presbyopia), so we assume reading glasses, which focus at a fixed distance. Anything closer or farther blurs, with blur size `0.057 × pupil(mm) × defocus(D)` degrees.
4. More light **scatters** inside the eye, which adds a veil that lowers contrast (CIE 146).

→ `src/science/vision.ts` (one section per sentence)

### 1.10 Colour: cones and adaptation

We see colour with three cone types: L, M and S (long, medium and short wavelengths). To simulate the yellow lens, we:

1. turn each screen primary (red, green, blue) into a spectrum;
2. filter it by the extra lens density;
3. compute the cone responses.

Then comes the key step. The brain **re-adapts** so that white still looks white (von Kries adaptation), so we rescale each cone type until white matches again. The result is that blues get darker and blue–yellow differences shrink, but the picture is not tinted yellow.

→ `src/science/vision.ts → lensRgbMatrix()`

### 1.11 Probability for fingers

When you aim at a point, your finger lands near it, not on it. We model the landing spot as a **normal (Gaussian) distribution** with spread σ in each direction. On top of that is a small chance ε of a "lapse": a slip, a long press, or a second finger.

For a target w × h aimed at its centre:

```
P(hit) = (1 − ε) · P(|X| < w/2) · P(|Y| < h/2)
```

`P(|X| < w/2)` comes from the normal **CDF**. We fitted σ and ε to published miss rates for older adults, so the fitted model's miss rates are within 4 percentage points of the data.

→ `src/science/motor.ts → hitProbability()`, `touchSigmaMm()`, `touchLapse()`

### 1.12 Two laws of human speed

- **Fitts's law:** time to point = `a + b · log2(D/W + 1)`, where D is distance and W is target width. The log term is the "index of difficulty" in bits. Older adults have a larger b: 175 vs 100 ms per bit.
- **Hick–Hyman law:** time to choose among N options = `a + b · log2(N)`. More choices take longer, and the extra time grows with age.

→ `src/science/motor.ts → fittsMs()`, `src/science/cognition.ts → hickMs()`

### 1.13 How we know it is right: validation

- **Reproduce a published number.** If a paper says the pupil is 3.34 mm under certain conditions, our code must give 3.34 mm. → `test/validation/models.test.ts`
- **Training vs held-out data.** If you tune a parameter on some data, matching that data proves little. We tuned one number (β) on the 60s and 70s groups and tested on the 80s group, which we never tuned on.
- **RMSE** (root mean square error) is the typical size of the gap between model and data. We measure it in log units, so 0.16 log is about a factor of 1.45.
- **Precision and recall**, which the research study will measure:
  - precision: of the problems we flag, how many real people actually hit?
  - recall: of the problems real people hit, how many did we flag?
- **Confidence intervals** say how sure an estimate is; with few participants they are wide. We will report them, not just averages.

---

## Part 2: How a run works, end to end

1. **Target.** `src/cli.ts → resolveTarget()` turns `localhost:5173`, `example.com`, a file or a PNG into something to load.
2. **Capture.** `src/capture/capture.ts → capturePage()` opens the page in headless Chromium, emulating the device. It records:
   - a screenshot of each screen;
   - every text block's font, size, colour and background;
   - every control's size and position;
   - media, motion and the viewport settings.

   The page-side code is in `src/capture/inpage.ts`.
3. **Calibration.** `src/capture/calibration.ts → captureCalibration()` renders black reference text in the page's own font at 16 sizes. This is the legibility yardstick (DECISIONS.md D-7).
4. **Simulation.** `src/sim/tiles.ts → simulateTiled()` runs `src/sim/pipeline.ts → simulateVision()` one screen at a time, in this order: ambient → lens → scatter → defocus → CSF → colour.
5. **Rules.** `src/audit/audit.ts → evaluate()` runs every rule in `src/audit/rules/`. Each rule returns findings with:
   - severity and confidence;
   - measurements;
   - citations, standards, and a fix in English and Japanese.
6. **Score.** `src/audit/score.ts → score()`.
7. **Report.** `src/report/write.ts → writeReport()` writes:
   - the HTML report;
   - JSON, SARIF and the Markdown summary;
   - the badge;
   - crops, the side-by-side image, the GIF and the MP4 (`src/report/media.ts`).
8. **Agent mode.** `src/mcp/server.ts → createServer()` exposes the same engine as tools. `src/agent/session.ts → AgentSession` is the simulated person:
   - what they can read (`observe`);
   - where taps land (`landing`);
   - how long things take (the simulated clock);
   - what they remember (`remember`).

---

## Part 3: 30 interview questions

**1. In one sentence, what is age-anything?**
A tool that shows you, and lets an AI agent experience, how a typical 80-year-old sees and uses your app, finds what blocks them using published ageing data, and proves your fixes worked. (`README.md`)

**2. Why not just blur the screenshot?**
Because ageing does not blur everything equally. Older adults read bold black text fine but lose faint, thin text. Blues darken, but white stays white. Uniform blur exaggerates some problems and hides others. We model each effect separately from data. (`SCIENCE.md` §1; DECISIONS.md D-4, D-5)

**3. Why does viewing distance matter so much?**
The eye measures visual angle, and so does every threshold in vision science. A 16 px font size is about 28.5 arcmin on our phone profile at 32 cm and 25.4 arcmin on a 24″ monitor at 60 cm. That is similar, because CSS pixels were designed that way. But the same monitor viewed from 90 cm gives 16.9 arcmin. Distance also sets the defocus for someone wearing reading glasses, which is often the bigger effect. (`src/science/devices.ts → cssPxToArcmin()`)

**4. Why do you convert to linear light first?**
Blur and scatter are physical: light adds up. sRGB values are not proportional to light, so averaging them gives wrong (too dark) results at edges. (`src/sim/image.ts → srgbToLinear()`)

**5. Walk me through the vision pipeline.**
Light travels screen → lens → scatter → focus → retina/brain, and we simulate it in that order:

1. reflections from room light;
2. lens filtering with white re-adaptation;
3. extra intraocular straylight (FFT convolution);
4. defocus (disc blur);
5. neural contrast loss on a Laplacian pyramid;
6. reduced colour discrimination.

(`src/sim/pipeline.ts → simulateVision()`)

**6. Why simulate only the *difference* from a 25-year-old eye?**
The person looking at our output already has a young eye with its own lens and scatter. Applying the full older-eye effect would count the young part twice. (DECISIONS.md D-3; `REFERENCE_AGE` in `src/science/vision.ts`)

**7. What is the CSF, and how did you get it for older adults?**
The contrast sensitivity function is sensitivity versus spatial frequency. For young adults we fitted a log-parabola to Owsley 1983's 20s group. For ageing we used Mantiuk & Ramponi's neural-loss form, which grows with age and frequency. (`src/science/vision.ts → csfYoung()`, `neuralLossLog10()`)

**8. You changed a published parameter. Isn't that cheating?**
It would be if we hid it or tested on the same data. With the published β our simulator under-predicted loss. We re-fitted only β, on the 60s and 70s groups, and kept the 80s group held out: its RMSE fell from 0.249 to 0.161 log. An independent dataset (Yan 2017) also passes. All of this is in SCIENCE.md and PROOF.md. (`scripts/calibrate-csf.ts`; `test/validation/csf.test.ts`)

**9. How do you "measure" a CSF from a simulator?**
Like testing a person. We render stripes at a given frequency and contrast and run them through the whole simulator, then search (bisection) for the input contrast at which the output contrast just reaches a young person's threshold. One over that contrast is the simulated older person's sensitivity. (`src/validation/psychophysics.ts → recoveredSensitivity()`)

**10. What is a Laplacian pyramid and why use it?**
It splits an image into one-octave frequency bands that add back up exactly. It lets us apply a different threshold to each band, which is what the CSF needs, and it is fast. (`src/sim/pyramid.ts`; property test in `test/pyramid.test.ts`)

**11. Why subtract thresholds instead of dividing contrast?**
Contrast constancy: above threshold, older adults perceive high contrast almost normally. Subtracting removes near-threshold detail and keeps strong detail. Dividing would wash out everything, which looks like a cartoon. (`src/sim/pipeline.ts → mapContrast()`; DECISIONS.md D-5)

**12. Why does the yellow lens not make the image yellow?**
Because people adapt. The brain rescales each cone type so that white looks white (Werner & Schefrin 1993 found no age change in perceived white). We apply that rescaling, so the real effect remains: darker blues and weaker blue–yellow contrast. (`src/science/vision.ts → lensRgbMatrix()`)

**13. What does the straylight stage do, and why the FFT?**
Older eyes scatter more light, which adds a veil and lowers contrast, especially near bright areas. The CIE 146 glare function spreads over tens of degrees, so direct convolution is too slow. The FFT makes the cost independent of kernel size. We check the model against clinical straylight norms: within 0.06 log. (`src/science/vision.ts → straylightDeltaPsf()`, `src/sim/fft.ts`)

**14. Why is a monitor blurry for an 80-year-old with reading glasses?**
At 80 the eye has essentially no focusing range left. +2.5 D readers focus sharply at about 40 cm, and with ±0.5 D depth of focus a 60 cm screen is 0.33 D out of focus. Progressive lenses fix this, which is why `--glasses progressive` exists. (`src/science/vision.ts → defocusD()`)

**15. How do you decide text is too faint?**
With a yardstick. We render black text in the page's font at many sizes on the same device and simulate it. Black text at the critical print size is, by MNREAD's definition, read at full speed. We then compare each real text's contrast at the eye, scaled by how much contrast text of its size keeps, against that yardstick. Below 0.75 is moderate and below 0.45 is serious. Those thresholds are heuristics the study will calibrate. (`src/audit/legibility.ts → assessText()`; DECISIONS.md D-7)

**16. Why not just use the WCAG contrast ratio?**
We do: it is a separate rule. But WCAG ignores size, age, glare and glasses. Grey text that passes 4.5:1 can still disappear at 13 px for an 80-year-old in daylight. The two rules answer different questions: "does it meet the standard?" and "can this person read it?". (`src/audit/rules/vision.ts`)

**17. What is the critical print size?**
The smallest print a person reads at full speed. It grows with age, from 0.08 logMAR at 23 to 0.34 at 81 (Calabrèse 2016, 645 people). We measure each text's real x-height in arcmin and compare. (`src/science/cognition.ts → criticalPrintSizeLogMAR()`)

**18. How do you predict missed taps?**
The landing point is a 2-D Gaussian with spread σ, plus a lapse chance ε. We fitted σ = 1.83 mm and ε = 3.1 % to Kobayashi 2011's older adults, and the fit is within 4 points at every target size. Then P(miss) for any button follows from the normal CDF. (`src/science/motor.ts → hitProbability()`)

**19. Why don't you predict mouse misses?**
With a mouse, people slow down instead of missing. The only older-adult mouse error rate we could verify mixed pointing with dragging, so deriving a miss model from it predicted 34 % misses on ordinary links, which is absurd. So mouse findings use WCAG's 24 px minimum plus a Fitts's-law time cost. (DECISIONS.md D-8)

**20. How does agent mode keep the AI honest about being 80?**
The agent never sees the real page:

- Text comes through the same legibility model. Hard text is garbled and unreadable text is omitted.
- Its clicks land with the same scatter model.
- A simulated clock charges reading, choosing, pointing and typing time.
- Its memory holds about three items.

(`src/agent/session.ts`)

**21. Why give the agent text plus an image, not just an image?**
A vision model might read a blurred image better or worse than an older person. The text channel ties what the agent can read to our validated model, so runs are reproducible and comparable. (DECISIONS.md D-15)

**22. How is the score computed, and is it scientific?**
Each finding adds `weight(severity) × confidence × (1 + log2(count))` to its domain. The domain score is `100·exp(−P/25)`, and the overall score is a weighted mean. It is a **design choice** to rank problems, not a measurement. Whether it predicts real task success is the research question. (`src/audit/score.ts`; DECISIONS.md D-10)

**23. What happens past the age of your data?**
We extrapolate, and every report says so. Most sources end around 80–81, which is why 80 is the default. 85 is offered, but flagged. (`EXTRAPOLATION_AGE` in `src/audit/profiles.ts`)

**24. How do you test something this visual?**
Four layers:

- **unit tests:** maths, rules;
- **property tests** with fast-check: the pyramid reconstructs any image, the score never rises when a finding is added, miss rate falls as size grows;
- **validation tests** that reproduce published numbers;
- **end-to-end tests:** a planted-problem page must be flagged, and its fixed twin must score high; a full MCP session must work.

CI runs all of them on Windows, macOS and Linux. (`test/`; `.github/workflows/ci.yml`)

**25. How do you know the planted test isn't rigged?**
Partly it is: we built it, so it tests recall of known problems, not real-world accuracy. That is why AgeBench needs outside cases, and why the real test is the study, which compares against real older adults. PROOF.md marks this "partial". (`bench/agebench/`)

**26. How does the research study work?**
Older adults do scripted tasks on real and planted pages while we record where they struggle. We compare four predictors against what actually happened, using precision/recall and task-success prediction with confidence intervals:

- age-anything;
- an LLM told to "pretend to be 80";
- axe-core;
- Lighthouse.

The arXiv paper gets written only from real data. (`research-kit/`, in progress)

**27. What about privacy?**
Everything runs locally, with no telemetry and no accounts. Shared reports do not show your local folder paths (`src/audit/audit.ts → publicUrl()`). The tool only loads the pages you ask for.

**28. Why Apache-2.0?**
It is permissive, so companies can put it in CI. It includes a patent grant, and its NOTICE file carries data attribution and the "no medical claims" statement. (DECISIONS.md D-11)

**29. What is the biggest weakness right now?**
No human validation yet: every check is against published lab data, not against older adults using real apps. Also:

- the colour stage has no end-to-end check;
- touch data above 70 is extrapolated;
- the score weights are unvalidated choices.

(PROOF.md)

**30. What would you do with more time?**

- Run the study.
- Add opt-in eye conditions: cataract, AMD, glaucoma drawn as blurred patches (not a black tunnel, per Crabb 2013), diabetic retinopathy.
- Add a hearing simulation for audio.
- Use the JIS S 0032 Japanese legibility method.
- Grow AgeBench with outside contributors.
- Run the Age-Readiness Index of US and Japanese public sites, including disaster information pages for Miyagi and Sendai.
