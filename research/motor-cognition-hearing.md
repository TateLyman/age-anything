# Motor, cognition and hearing parameters for older-adult simulation

Compiled 2026-12-12 for `age-anything`. This is design and research input, not medical guidance.

## Status labels

| Label | Meaning |
|---|---|
| **VERIFIED** | Number read from the full text or official page, fetched in this session. |
| **VERIFIED-ABSTRACT** | Number read from the published abstract (fetched from OpenAlex, Crossref or the publisher), not from the full text. |
| **SECONDARY** | Number read in a fetched paper that cites the primary source. The primary source was not read. |
| **DERIVED** | Calculated here from verified numbers, such as a unit conversion or a formula evaluation. The calculation is shown. Not a published value. |
| **ASSUMPTION** | An engineering choice for the simulator with no direct source. Calibrate it in the validation study. |
| **UNVERIFIED** | Claimed in the literature or a search snippet, but not confirmed in this session. Do not rely on it. |

Unit conversions used below:
- Kobayashi 2011 small device: 163 ppi, so 1 px = 25.4/163 = 0.1558 mm.
- Kobayashi 2011 large device: 66 ppi (2x emulation), so 1 px = 0.385 mm.
- Moffatt 2007 Tablet PC: 120 DPI, so 1 px = 0.2117 mm.

---

# MOTOR

## 1. Fitts's law parameters: older vs younger adults

### 1a. Sleimen-Malkoun, Temprado & Berton (2013a): stylus aiming with varying amplitude
- **Citation:** "Age-related dedifferentiation of cognitive and motor slowing: insight from the comparison of Hick–Hyman and Fitts' laws." *Frontiers in Aging Neuroscience* 5:62. DOI [10.3389/fnagi.2013.00062](https://doi.org/10.3389/fnagi.2013.00062).
- **Fetched:** https://pmc.ncbi.nlm.nih.gov/articles/PMC3797466/ (open access).
- **Participants:** young N=10, 26±3 y; old N=14, 78±7 y.
- **Task:** Wacom stylus, 5 amplitudes from 28 to 448 mm, ID 3–7 bits.
- **Status:** VERIFIED.

```
Fitts efficiency function, MT = a + b*ID (ms)
  young: b = 105 ms/bit, a = -111.5 ms, R² = 0.98
  old:   b = 147 ms/bit, a = -100.3 ms, R² = 0.96   (slope old > young, p < .05; intercepts n.s.)
  slope ratio old/young = 1.40   [DERIVED]

Mean MT (SD), ms:
  ID   young       old
  3    228 (48)    387 (122)
  4    296 (64)    460 (103)
  5    401 (55)    604 (138)
  6    500 (34)    746 (172)
  7    652 (47)    980 (201)
  ratio old/young: 1.70 at ID 3, 1.50 at ID 7   [DERIVED]
```

### 1b. Sleimen-Malkoun, Temprado & Berton (2013b): discrete Fitts task with varying width
- **Citation:** "Age-related changes of movement patterns in discrete Fitts' task." *BMC Neuroscience* 14:145. DOI [10.1186/1471-2202-14-145](https://doi.org/10.1186/1471-2202-14-145).
- **Fetched:** https://pmc.ncbi.nlm.nih.gov/articles/PMC3833178/
- **Participants:** young 25±1.7 y; elderly 80±5.4 y (72–88); N=9 per group.
- **Task:** D = 27 cm; 9 target widths, ID 3.5–7.5 bits.
- **Status:** VERIFIED. The extraction tool flagged some significance markers in the table as hard to align.

```
MT = α + β*ID
  young:   α = 49.05 ms,  β = 77.12 ms/bit, R² = .97
  elderly: α = 444.21 ms, β = 80.97 ms/bit, R² = .96
MT at ID 3.5: young 338 (73) ms, elderly 747 (272) ms
MT at ID 7.5: young 638 (123) ms, elderly 1082 (373) ms
```

**Implementation note.** The two studies disagree on where slowing appears:
- Varying amplitude: the slope rises by about 1.4x.
- Varying width: mostly a large intercept, about +400 ms.

For a simulator, model both:
- Multiply the slope b by 1.2–1.5.
- Add an intercept penalty of 0–400 ms.

Calibrate these values. The SD of MT for older adults is 2–4x that of young adults, so sample MT from a distribution rather than using a constant.

### 1c. Jastrzembski & Charness (2007): Model Human Processor parameters for older adults
- **Citation:** "The Model Human Processor and the older adult: Parameter estimation and validation within a mobile phone task." *J. Exp. Psychol.: Applied* 13(4):224–248. DOI [10.1037/1076-898X.13.4.224](https://doi.org/10.1037/1076-898X.13.4.224).
- **Fetched:** https://pmc.ncbi.nlm.nih.gov/articles/PMC4591021/ (Table 12).
- **Older group:** meta-analytic weighted means from studies with mean age above 60. The validation sample had a mean age of 69.
- **Status:** VERIFIED.

```
parameter                         young (Card et al. 1983)   older (Jastrzembski 2006)   ratio
Fitts' law slope                  100 ms/bit (70–120)        175 ms/bit (163–199)        1.75
Perceptual processor cycle        100 ms (50–200)            178 ms (161–195)            1.78
Cognitive processor cycle          70 ms (25–170)            118 ms (102–134)            1.69
Motor processor cycle              70 ms (30–100)            146 ms (128–164)            2.1
Saccade duration                  230 ms (70–700)            267 ms (248–286)            1.16
Visual image store half-life      200 ms (90–1000)           159 ms (135–183)            0.8
Power law of practice exponent    0.4 (0.2–0.6)              0.49 (0.39–0.59)            1.2
Effective working memory          7 items (5–9)              5.4 items (4.9–5.9)         0.77
Pure working memory               2.5 items (2.0–4.1)        2.3 items (1.86–2.52)       0.92
Validation: older-adult KLM models fit keystroke-level data, R = 0.99 (abstract)
```

### 1d. Findlater, Froehlich, Fattal, Wobbrock & Dastyar (2013): mouse vs touch
- **Citation:** "Age-related differences in performance with touchscreens compared to traditional mouse input." CHI 2013, pp. 343–346. DOI [10.1145/2470654.2470703](https://doi.org/10.1145/2470654.2470703).
- **Fetched:** https://faculty.washington.edu/wobbrock/pubs/chi-13.04.pdf (full text).
- **Status:** VERIFIED.

```
Participants: younger N=20, 19–51 y (M 27.7, SD 8.9); older N=20, 61–86 y (M 74.3, SD 6.6)
Devices: iPad 3 (flat on table) vs laptop + Logitech M310 mouse; A = 344 px
Min touch target W = 9.2 mm (48 px)
Tasks (ISO 9241-9 style): pointing, dragging, crossing, steering

Mean MT, equal-ID trials (all four tasks pooled):
  overall: older 1.34 s, younger 0.72 s
  older:   desktop 1.62 s -> touch 1.06 s  (-35%)
  younger: desktop 0.79 s -> touch 0.66 s  (-16%, trend p = .082)
  ratio old/young: desktop 2.05, touch 1.61   [DERIVED]

Error rate:
  older:   desktop 4.18% (SD 4.71), touch 0.75% (SD 1.02)
  younger: desktop 2.89% (SD 2.36), touch 0.26% (SD 0.67)
  (age differences in error rate not significant)

Pinch-to-zoom (touch only): older 1.88 s, younger 1.13 s per trial
  errors: older zoom-out 1.58% (SD 2.92), zoom-in 2.00% (SD 4.97)
          younger zoom-out 0.26%, zoom-in 0%

Task ranking:
  older on touch: dragging slowest, then steering; crossing ≈ pointing fastest
  older on desktop: steering slowest and rated hardest
```

No throughput (bits/s) is reported.

### 1e. Other candidates the brief named

| Source | Status | What was confirmed | What was not obtained |
|---|---|---|---|
| Smith, Sharit & Czaja (1999). "Aging, motor control, and the performance of computer mouse tasks." *Human Factors* 41(3):389–396. DOI [10.1518/001872099779611102](https://doi.org/10.1518/001872099779611102) | VERIFIED-ABSTRACT only | N=60; ages 20–39, 40–59, 60–75; pointing, clicking, double-clicking and dragging. Age differences on clicking and double-clicking. | Full text paywalled. No MT, a/b or error values obtained. Secondary sources (Hollinworth & Hwang, item 3) say slip errors drove the age differences. |
| Ketcham, Seidler, Van Gemmert & Stelmach (2002). *J Gerontol B* 57(1):P54. DOI [10.1093/geronb/57.1.P54](https://doi.org/10.1093/geronb/57.1.P54) | VERIFIED-ABSTRACT | 15 older (M 68) vs 15 young (M 23); digitizing tablet; older adults do not scale velocity or primary-submovement distance. | The "30% to 70% longer" movement time figure is SECONDARY, cited by Leitão & Silva 2012. |
| Walker, Philbin & Fisk (1997). *J Gerontol B* 52B(1):P40. DOI [10.1093/geronb/52B.1.P40](https://doi.org/10.1093/geronb/52B.1.P40) | VERIFIED-ABSTRACT | Older adults show a higher noise-to-force ratio and lower perceptual-feedback efficiency, and compensate with more, slower submovements. | No numbers obtained. |
| Hertzum & Hornbæk (2010). "How age affects pointing with mouse and touchpad." *IJHCI* 26(7):703–734. DOI [10.1080/10447318.2010.487198](https://doi.org/10.1080/10447318.2010.487198) | VERIFIED-ABSTRACT | Groups aged 12–14, 25–33 and 61–69; elderly slowest; touchpad slowed elderly most. | Throughput values UNVERIFIED (paywalled). |
| Chaparro et al. (1999). *Int J Ind Ergonomics* 24:503–513 | UNVERIFIED | Cited by Findlater 2013 for older adults being slower at pointing and dragging. | Full text not obtained. |
| Hourcade & Berkel (2008). *Interacting with Computers* 20(1):166–183. DOI 10.1016/j.intcom.2007.10.002 | SECONDARY | Moffatt 2007 reports groups aged 18–22, 50–64 and 65–84 using pen tap vs touch; at the smallest target (3.8 mm) the oldest group was "somewhat more accurate using touch". | No numbers obtained. |

**Gap:** I found no open-access paper giving ISO 9241-9 mouse throughput (bits/s) by age. For mouse simulation, use 1a–1d.

---

## 2. Touch accuracy, target size and gestures

### 2a. FFitts law: Bi, Li & Zhai (2013), young adults only
- **Citation:** "FFitts law: modeling finger touch with Fitts' law." CHI 2013, pp. 1363–1372. DOI [10.1145/2470654.2466180](https://doi.org/10.1145/2470654.2466180).
- **Fetched:** https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/41645.pdf
- **Participants:** 12 participants aged 18–45; HTC Nexus phone; index finger in hold-and-tap posture.
- **Status:** VERIFIED.

```
Dual-distribution model:
  σ² = σr² + σa²
  σr = sqrt(σ² − σa²)
  ID_f = log2( A / sqrt(2πe(σ² − σa²)) + 1 )
  T    = a + b * ID_f

σa (absolute finger precision, from a calibration task on a 2.4 mm target, 1000 ms between trials):
  1D tasks: σa = 0.94 mm
  2D tasks: σa = 1.5 mm   (bivariate SD_xy; authors suggest 0.94 and 1.5 mm as approximations)

Regression fits:
  1D: T = 115.4*ID_f + 109.8 ms  (R² = .96)
      vs ID_e: 145.5x + 77.7 (R² = .86); vs ID_n: 62.4x + 243.8 (R² = .95)
  2D: T = 105.0*ID_f + 147.7 ms  (R² = .96)
      vs ID_e: 136.1x + 153.1 (R² = .79); vs ID_n: 52.4x + 292.2 (R² = .85)

1D endpoint SD σ (mm) and error rates:
  W 2.4 mm:  σ 1.21–1.33,  errors 29–38%
  W 4.8 mm:  σ 1.52,       errors 11–14%
  W 7.2 mm:  σ 1.66–1.78,  errors 3–6%
2D: W = 2.4 mm at A = 20 mm -> σ 1.68 mm, error 66%
```

**Implementation.** Sample the touch endpoint as target centre + bias + N(0, σ_total²), where:
- σ_total² = σr² + σa².
- σr comes from the speed-accuracy term.
- σa is a per-age-band constant.

Bi et al. measured young adults only. For older adults, use the Kobayashi values in 2b. The age-band values in the parameter sheet below are ASSUMPTION.

### 2b. Kobayashi, Hiyama, Miura, Asakawa, Hirose & Ifukube (2011): older adults on mobile touchscreens
- **Citation:** "Elderly user evaluation of mobile touchscreen interactions." INTERACT 2011, LNCS 6946, pp. 83–99. DOI [10.1007/978-3-642-23774-4_9](https://doi.org/10.1007/978-3-642-23774-4_9).
- **Fetched:** https://link.springer.com/content/pdf/10.1007/978-3-642-23774-4_9.pdf (open access).
- **Status:** VERIFIED, except the mm values, which are DERIVED.

```
Participants: 20 Japanese aged 60s–70s (14 F); iPod touch (163 ppi) and iPad (66 ppi emulation)

Touch offset on a 30-px target, small device (x positive = right; derived mm in brackets):
  Week 1: x mean +12.9 px (SD 10.0) [+2.01 mm, SD 1.56 mm]
          y mean  +2.0 px (SD  9.7) [+0.31 mm, SD 1.51 mm]
  Week 2: x mean +8.28 px (SD 24.2) [+1.29 mm, SD 3.77 mm]
          y mean  +1.8 px (SD 31.2) [+0.28 mm, SD 4.86 mm]
  Touches mostly within (−25, −25) to (+25, +25) px, i.e. about ±3.9 mm
  Rightward bias attributed to right-hand use

Tap error rate (at least one miss before success):
  small device: 30 px 39%, 50 px 6.5%, 70 px 5.6%
                [4.7 / 7.8 / 10.9 mm, DERIVED]
  large device: 30 px 13.6%, 50 px 1.4%, 70 px 1.7%
                [11.5 / 19.2 / 26.9 mm, DERIVED]

Tap contact time: 105 ms (SD 43) week 1; 114 ms (SD 76) week 2
  Slow, pressed taps were misread as "hold"/long-press or as drag
  (one participant needed 32 touches for one target)

Mean completion times, week 1 (large / small device):
  tap 0.77 / 1.02 s; drag 2.09 / 2.17 s; pinch without pan 2.69 s (large); pinch with pan 4.57 s (large)
  practice gains over one week: tap 7–9%, drag 18–24%, pinch 28–30%
  zoom-in (spread) harder than zoom-out on the small device: 3.13 s for 50 -> 200 px
```

### 2c. Jin, Plocher & Kiff (2007): button size and spacing
- **Citation:** "Touch screen user interfaces for older adults: button size and spacing." UAHCI 2007, LNCS 4554, pp. 933–941. DOI [10.1007/978-3-540-73279-2_104](https://doi.org/10.1007/978-3-540-73279-2_104).
- **Fetched:** https://link.springer.com/content/pdf/10.1007/978-3-540-73279-2_104.pdf
- **Status:** VERIFIED.

```
Apparatus: 17-inch ELO touchscreen
Exp 1: N=26, aged 53–84
Exp 2: N=40, aged 50–85 (M 70.08, SD 6.39)
Sizes tested 6.35–26.67 mm; spacings 0, 3.17, 6.35, 12.7, 19.05 mm

Recommendations (Section 4):
  isolated button, RT about 1400 ms acceptable  -> minimum 11.43 mm square
  better performance                            -> 19.05 mm square
  rows of adjacent buttons, limited space       -> 16.51 mm acceptable; 19.05 mm preferred
  spacing                                       -> 3.17–12.7 mm; 6.35 mm preferred and most accurate
  0 mm spacing                                  -> lowest accuracy and lowest preference

Exp 2 accuracy: mean 98.85%; highest at 19.05 mm (99.6%)
Low-dexterity (Purdue pegboard) RT curve flattens at 19.05 mm; high-dexterity at 16.51 mm
```

Note: 19.05 mm (0.75 in) is also the EIA minimum that Jin et al. cite.

### 2d. Leitão & Silva (2012): smartphone tap and swipe
- **Citation:** "Target and spacing sizes for smartphone user interfaces for older adults: design patterns based on an evaluation with users." PLoP 2012.
- **Fetched:** https://mural.maynoothuniversity.ie/6045/1/PS-Target-Spacing.pdf
- **Status:** VERIFIED.

```
Participants: N=40 aged 65–95 (M 76.88); Nexus S (52.32 x 87.12 mm display)
Sizes 7, 10.5, 14, 17.5, 21 mm; spacings 0, 3.5, 7, 10.5 mm and non-adjacent

Tap:   accuracy significantly lower below 14 mm; no difference above 14 mm
Swipe: accuracy significantly lower below 10.5 mm
Patterns (mean accuracy > 97%): tap ≥ 14 mm; swipe ≥ 17.5 mm
Spacing: no significant effect
Best performance: targets 14–17.5 mm (vs 7–9 mm in platform guidelines of the time)
```

### 2e. Gao & Sun (2015)
- **Citation:** "Examining the usability of touch screen gestures for older and younger adults." *Human Factors* 57(5). DOI [10.1177/0018720815581293](https://doi.org/10.1177/0018720815581293).
- **Status:** VERIFIED-ABSTRACT.

```
40 older + 40 younger; large inclined touch screens
Buttons larger than 15.9 x 9.0 mm gave better performance and satisfaction
Spacing mattered only at very small or very large sizes
Rightward and downward drags preferred
Older users preferred "click-to" designs over multi-finger direct manipulation
```

### 2f. Elboim-Gabyzon, Weiss & Danial-Saad (2021): double-tap, drag and pinch, ages 75–90
- **Citation:** "Effect of age on the touchscreen manipulation ability of community-dwelling adults." *IJERPH* 18(4):2094. DOI [10.3390/ijerph18042094](https://doi.org/10.3390/ijerph18042094).
- **Fetched:** https://pmc.ncbi.nlm.nih.gov/articles/PMC7924826/
- **Status:** VERIFIED. The pinch rows in the source table are unlabelled, so they are not used.

```
Middle-aged N=25 (53.4 ± 5.9, 46–63) vs elderly N=28 (81.9 ± 4.2, 75–90); dominant hand
Values: middle-aged (MA) vs elderly (EG)

Double tap:
  test duration 8.4 ± 1.5 s vs 18.2 ± 10.3 s
  taps used     10.7 ± 2.4  vs 19.3 ± 12.0
  touches outside target 0.6 vs 1.9
  touch time    0.5 ± 0.2 s vs 1.9 ± 2.0 s
Drag (all directions):
  duration      29.7 vs 58.7 s
  attempts      8.1 vs 14.8
  touches outside target 1.6 vs 9.6
Touch corners: reaction time 1.2 vs 2.0 s
```

Implementation: double-tap on touch is hard for people in their 80s; about 1.8x the taps are needed (19.3/10.7, DERIVED).

### 2g. Moffatt & McGrenere (2007): pen "slip" and "drift"
- **Citation:** "Slipping and drifting: using older users to uncover pen-based target acquisition difficulties." ASSETS 2007. DOI [10.1145/1296843.1296848](https://doi.org/10.1145/1296843.1296848).
- **Fetched:** https://www.cs.ubc.ca/~joanna/papers/ASSETS2007_Moffatt.pdf
- **Status:** VERIFIED; mm values DERIVED.

```
Groups (12 each): young 18–54 (M 31.7), pre-old 55–69 (M 62.1), old 70–85 (M 76.3)
Tablet PC, 120 DPI; targets 3, 6, 12 mm

Slips (pen lands on target, slides off before lift):
  increase with age; near-misses do not
  slip length: mean 12 px [2.5 mm], median 9 [1.9 mm], SD 7 [1.5 mm], max 49 [10.4 mm]
  >90% of slips < 25 px [5.3 mm]
Slips + near-misses = 90% of all errors
Drift (hover opens an adjacent menu): 35/36 participants affected; older groups drifted more
```

### 2h. Platform minimums (for reference): WCAG 2.2
- **Fetched:** https://www.w3.org/TR/WCAG22/
- **Status:** VERIFIED.

```
2.5.8 Target Size (Minimum), AA:  at least 24 x 24 CSS px (spacing exception)
2.5.5 Target Size (Enhanced), AAA: at least 44 x 44 CSS px
```

---

## 3. Tremor and double-click

### 3a. Frequency and prevalence

| Value | Source | Status |
|---|---|---|
| Physiological tremor ≈ 8–12 Hz; essential tremor ≈ 4–12 Hz; Parkinsonian ≈ 3–8 Hz | Hess & Pullman 2012, as cited in Shanghavi et al. 2024, *Sci Rep* 14:9765, DOI [10.1038/s41598-024-60286-1](https://doi.org/10.1038/s41598-024-60286-1) (fetched PMC11059369). The best young-vs-older classification band was 9–13 Hz (AUROC 0.86, accuracy 89%). | SECONDARY |
| Cursor-tremor frequency from Bing mouse logs, band 1–15 Hz, oscillations ≤15 px. Mean (SD): <18 y 7.38 Hz (3.65); 18–24 y 7.09 Hz (3.57); ≥50 y 6.88 Hz (3.32). Tremor events per searcher: ≥50 y M 4.11 (SD 8.49) vs <18 y 2.35 (SD 2.24). Effect sizes tiny (η² ≤ .004). | White & Horvitz 2019, *npj Digit Med* 2:93, DOI [10.1038/s41746-019-0171-4](https://doi.org/10.1038/s41746-019-0171-4) (fetched PMC6760188) | VERIFIED |
| Essential tremor prevalence age ≥65: 5.79% (95% CI 4.14–8.05%). Oldest groups: median 9.3%. Prevalence rises 74% per decade of age. | Louis & McCreary 2021, *Tremor Other Hyperkinet Mov* 11:28, DOI [10.5334/tohm.632](https://doi.org/10.5334/tohm.632) | VERIFIED |
| 23% of 100 "normal" people aged 70–91 (M 76.0) had mildly abnormal, ET-like tremor; only 10 of 23 were aware of it | Elble 1998, *Mov Disord* 13(3):457–464, DOI [10.1002/mds.870130314](https://doi.org/10.1002/mds.870130314) | VERIFIED-ABSTRACT |
| Age effects on finger-tremor amplitude and frequency depend on posture (N=190, ages 7–77) | Birmingham, Wharrad & Williams 1985, *JNNP* 48:788, DOI [10.1136/jnnp.48.8.788](https://doi.org/10.1136/jnnp.48.8.788) | VERIFIED-ABSTRACT. The amplitude numbers were in page images and were not extracted. |
| Physiological tremor amplitude ≈ 30 µm at rest, about 2x with hand extension and 4–5x with arm extension | Search-engine snippet; primary source not identified | UNVERIFIED |

### 3b. Amplitude anchors for pathological tremor: TETRAS upper-limb scale
- **Citation:** Elble et al. 2012, "Reliability of a new scale for essential tremor," *Mov Disord* 27(12):1567–1569. DOI [10.1002/mds.25162](https://doi.org/10.1002/mds.25162).
- **Fetched:** https://pmc.ncbi.nlm.nih.gov/articles/PMC4157921/
- **Status:** VERIFIED.

```
Rating -> maximum hand displacement:
  0 = none; 1 = barely visible; 1.5 = <1 cm; 2 = 1–<3 cm; 2.5 = 3–<5 cm
  3 = 5–<10 cm; 3.5 = 10–<20 cm; 4 = >20 cm
```

These anchors apply to postural and kinetic tremor of the whole limb. A mouse or the hand resting on a phone damps this a lot, so pointer jitter amplitude must be calibrated (ASSUMPTION).

### 3c. Tremor effect on touch: Dunlop & MacKenzie (2026)
- **Citation:** "Modelling and correcting the effects of tremor on touchscreen interaction." *Sensors* 26(18):5981. DOI [10.3390/s26185981](https://doi.org/10.3390/s26185981).
- **Fetched:** https://www.yorku.ca/mack/sensors2026.html
- **Status:** VERIFIED.

```
Induced tremor: TENS at 4 Hz on the phone-holding hand; levels 0/15/19/23 mA
Accelerometer means: 0.42 / 1.02 / 1.99 / 3.1 m/s²
Fitts throughput: 5.43 / 4.92 / 4.33 / 3.83 bits/s  (−9.4%, −20.3%, −28.9%)
Raw tap endpoint error 36.0 px (SD 6.1); corrected with a model 22.3 px
```

### 3d. Double-click: Hollinworth & Hwang (c. 2008)
- **Citation:** "Improving computer interaction for older people – studying mouse clicks." University of Reading, CentAUR item 1118. Venue not verified.
- **Fetched:** https://centaur.reading.ac.uk/1118/1/sse_nic_hollinworth.doc
- **Status:** VERIFIED (document text).

```
Participants: older N=12 (M 63.9) vs younger N=12 (M 20.8)
Setup: Windows XP; double-click interval 550 ms; movement tolerance 5 px; 46-px targets

Successful double-click inter-press interval: older 233.5 ms (se 12.1), younger 152.4 ms (se 14.0)
  Stable across 3 sessions (varies < 8 ms)
Unsuccessful double-click interval: older 724.7 ms (range 610–875), younger 751.7 ms

Errors over 3 sessions: older 1200 vs younger 471
  older:   timing-only 11.8%, movement-only 67.8%, combined 20.4%
  younger: timing-only 1.7%,  movement-only 81.1%, combined 17.2%
Movement errors per trial: older 0.11, younger 0.06

Authors suggest raising the double-click interval to about 750 ms
SteadyClicks freeze threshold cited: 100 px
```

| Related double-click figure | Source | Status |
|---|---|---|
| Laursen et al. 2001: double-click error 32.9% (elderly) vs 13.5% (young) | Search snippet of a review | UNVERIFIED |

---

## 4. Drag errors
- **Smith, Sharit & Czaja (1999).** The abstract confirms dragging was tested, but the drag numbers are not available (paywalled). UNVERIFIED.
- **Findlater 2013 (VERIFIED, 1d).** Dragging was the slowest touch task for older adults. Steering was the slowest and hardest mouse task.
- **Elboim-Gabyzon 2021 (VERIFIED, 2f).** Ages 75–90 needed 14.8 vs 8.1 drag attempts and touched outside the path 9.6 vs 1.6 times.
- **Kobayashi 2011 (VERIFIED, 2b).** A pressed, slow tap can register as a drag. Drag took 2.1–2.2 s in week 1.

**Implementation.** On drag, inject:
- early release (premature drop) with probability p_drop;
- path deviation from the tremor model.

p_drop is an ASSUMPTION; calibrate it. For mouse drags, also inject the "slip at release" offset from 2g and 3d.

---

# COGNITION

## 5. Processing speed and slowing factor

| Value | Source | Status |
|---|---|---|
| Brinley slope ≈ **1.5** for lexical tasks (older 65–75 vs younger 19–29); ≈ **2.0** for nonlexical tasks | Lima, Hale & Myerson 1991, "How general is general slowing? Evidence from the lexical domain," *Psychol Aging* 6(3):416–425, DOI [10.1037/0882-7974.6.3.416](https://doi.org/10.1037/0882-7974.6.3.416) | VERIFIED-ABSTRACT (via OpenAlex) |
| Three combined experiments: RT_old vs RT_young slope **1.46**, intercept −83 ms, r = .941. Brinley slopes in the literature "range from near 1 to 3". Diffusion-model nondecision slowing ≈ 50–70 ms. | Ratcliff, Spieler & McKoon 2004, *Psychon Bull Rev* 11(4):755–769, DOI [10.3758/bf03196631](https://doi.org/10.3758/bf03196631) (fetched PMC1479450) | VERIFIED |
| Hick–Hyman choice RT. Young: slope 76.9 ms/bit, intercept 316.7 ms. Old (78±7 y): slope 134.9 ms/bit, intercept 396.5 ms. RT at 0 bits 308 vs 413 ms; at 4 bits 600 vs 946 ms. | Sleimen-Malkoun et al. 2013a (see 1a) | VERIFIED |
| Speed accounts for much of the age-related variance in fluid cognition ("limited time" and "simultaneity" mechanisms) | Salthouse 1996, *Psychol Rev* 103(3):403–428, DOI [10.1037/0033-295X.103.3.403](https://doi.org/10.1037/0033-295X.103.3.403) | VERIFIED-ABSTRACT (qualitative). The core.ac.uk PDF returned 403; no numbers extracted. |
| A Brinley slope of 1.5 used as a hypothetical example | Verhaeghen 2011 (see item 7) | Illustrative only, not data |

```
Implementation (time-budget / reaction-time scaling):
  RT_old ≈ 1.5 * RT_young                 for reading and lexical/recognition steps
  RT_old ≈ 2.0 * RT_young                 for spatial/visual-search/novel-UI steps
  or use the Hick parameters for choice among N options:
    RT = 396.5 + 134.9 * log2(N) ms (old) vs 316.7 + 76.9 * log2(N) ms (young)
  The source samples are about 65–80 years old.
  85-year band: ASSUMPTION; extrapolate (e.g. ×1.2 over the 75 band) and validate.
```

## 6. Working memory

| Value | Source | Status |
|---|---|---|
| Central short-term capacity limit ≈ **4 chunks** (range 3–5) in young adults | Cowan 2001, *Behav Brain Sci* 24(1):87–114, DOI [10.1017/S0140525X01003922](https://doi.org/10.1017/S0140525X01003922) | VERIFIED-ABSTRACT |
| Older adults: effective WM 5.4 items (vs 7); pure WM 2.3 items (vs 2.5) | Jastrzembski & Charness 2007 (see 1c) | VERIFIED |
| Cross-sectional decline per year of age, in z units. Verbal simple span −0.012; verbal complex −0.014; spatial simple −0.028; spatial complex −0.024. Per material: digits −0.010/−0.015, letters −0.013/−0.012, words −0.014/−0.015, lines −0.029/−0.024, grids −0.028/−0.025, dots −0.026/−0.023 (simple/complex). Spatial declines faster than verbal. | Hale et al. 2011, *Psychol Aging* 26(1):92–110, DOI [10.1037/a0021483](https://doi.org/10.1037/a0021483) (fetched PMC3062735) | VERIFIED |
| Continuous decline from the 20s in speed, working memory and long-term memory; verbal knowledge increases across the life span (N=345) | Park et al. 2002, *Psychol Aging* 17(2):299–320, DOI [10.1037/0882-7974.17.2.299](https://doi.org/10.1037/0882-7974.17.2.299) | VERIFIED-ABSTRACT. Per-decade means not obtained (paywalled). Hale 2011 cites Park as Corsi −0.024 vs digit span −0.013 z/year (SECONDARY). |
| Bopp & Verhaeghen 2005 (*J Gerontol B* 60(5):P223) meta-analysis: age effects ordered simple span < backward digit span < working-memory span | Search snippet | SECONDARY |
| Storage-only span 6.2 (young) vs 5.5 (old) | Search snippet | UNVERIFIED |

```
DERIVED from Hale 2011, relative to a 25-year-old (multiply years by z/year):
  verbal complex span:  65 y −0.56 SD, 75 y −0.70 SD, 85 y −0.84 SD
  spatial complex span: 65 y −0.96 SD, 75 y −1.20 SD, 85 y −1.44 SD
  (linear extrapolation; the 85 value is ASSUMPTION)

Simulator memory limit, ASSUMPTION built on Cowan and Jastrzembski:
  young agent: 4 chunks
  65 band: 3–4
  75 band: 3
  85 band: 2–3
  Also: drop items not refreshed within N steps
```

## 7. Divided attention / dual-task

| Value | Source | Status |
|---|---|---|
| Dual-task latency effects are **additive**. The additive cost is larger in older adults than in younger adults, and larger than general slowing predicts. The cost is small and independent of task complexity. No age-specific dual-task deficit for accuracy (logit). Based on 33 studies (48 groups) for latency and 30 studies for accuracy. | Verhaeghen, Steitz, Sliwinski & Cerella 2003, *Psychol Aging* 18(3):443–460, DOI [10.1037/0882-7974.18.3.443](https://doi.org/10.1037/0882-7974.18.3.443) | VERIFIED-ABSTRACT |
| Dual-task cost **216 ms (older) vs 105 ms (younger)**. Stroop effect 480 vs 254 ms/item. | Verhaeghen 2011, "Aging and executive control: Reports of a demise greatly exaggerated," *Curr Dir Psychol Sci* 20(3):174–180, DOI [10.1177/0963721411408772](https://doi.org/10.1177/0963721411408772) (fetched PMC4389903; summarises the 2003 meta-analysis) | VERIFIED (secondary summary by the meta-analysis author) |

```
Implementation:
  when the agent must monitor a second stream (timer, notification, audio prompt),
  add +105 ms per step for young and +216 ms per step for old,
  on top of the general slowing factor
```

## 8. Familiarity with UI conventions, and technology adoption

### 8a. Icons: Leung, McGrenere & Graf (2011)
- **Citation:** "Age-related differences in the initial usability of mobile device icons." *Behaviour & Information Technology* 30(5):629–642. DOI [10.1080/01449290903171308](https://doi.org/10.1080/01449290903171308).
- **Fetched:** https://www.cs.ubc.ca/labs/edapt/papers/leung2011.pdf
- **Status:** VERIFIED.

```
Participants: 18 aged 20–37 (M 30.7) vs 18 aged 65+ (M 71.5)
Interpretation accuracy (correctly guess the icon's function), young vs old:
  overall:         75% vs 60%
  icon-only:       52% vs 38%
  icon + label:    86% vs 71%
  label-only:      87% vs 73%
  semantically close icons:  old 80%
  semantically far icons:    old 41%
  concrete+far 63 vs 43; abstract+far 62 vs 39
Identification (name the depicted object): 96% vs 86%
```

Implementation: when the persona meets an unlabelled icon, use these as success probabilities:

| Band | Probability |
|---|---|
| Young | 0.52 |
| 65+ | 0.38 |
| 65+, semantically far icon | 0.39–0.43 |
| 65+, labelled icon | 0.71 |

**Gap:** I found no peer-reviewed age-stratified recognition rates for the hamburger, kebab or share icons. The NN/g "Hamburger menu icon recognizability" article (Kaplan, 2025-06-13, https://www.nngroup.com/articles/hamburger-menu-icon-recognizability/) reports qualitative recognition only, with no sample size or age split. UNVERIFIED for older adults. This is a candidate measurement for our validation study.

### 8b. United States: Pew Research Center, 2026 NPORS
- **Survey:** conducted Jan 30 – Jun 18, 2026; N = 5,511; fact sheets dated 2026-10-19.
- **Fetched:** https://www.pewresearch.org/internet/fact-sheet/mobile/ and https://www.pewresearch.org/internet/fact-sheet/internet-broadband/
- **Status:** VERIFIED.

```
age     cellphone  smartphone  internet  home broadband
18–29   100%       97%         99%       74%
30–49    99%       97%         99%       83%
50–64    97%       91%         98%       83%
65+      96%       79%         89%       71%
```

No 75+ or 85+ split is published on these pages. Tablet figures were not on the page.

### 8c. Japan: MIC 令和7年 通信利用動向調査 (survey as of end of Aug 2025, published 2026-05-29)
- **Fetched:**
  - White paper CSV: https://www.soumu.go.jp/johotsusintokei/whitepaper/ja/r08/csv/f00283.csv (令和8年版情報通信白書, dated 2026-07-24)
  - Report PDF: https://www.soumu.go.jp/johotsusintokei/statistics/pdf/HR202500_001.pdf
- **Status:** VERIFIED (CSV). Device-share values are VERIFIED, but read from chart labels in the PDF text; spot-check against the PDF.

```
Individual internet use in the past year, by age (%)
        all   6–12  13–19 20–29 30–39 40–49 50–59 60–69 70–79 80+
2024   85.6  83.7  96.9  97.8  98.8  98.1  96.9  90.4  69.8  33.1
2025   85.7  80.1  96.8  97.2  98.6  97.6  96.4  91.2  71.9  37.1

Device used for internet, among internet users, 2025 (%, multiple answers):
  60–69: smartphone 88.7, feature phone  9.8, PC 55.6, tablet 20.6, TV 31.5
  70–79: smartphone 76.6, feature phone 16.3, PC 43.8, tablet 14.0, TV 24.9
  80+:   smartphone 58.7, feature phone 20.9, PC 34.2, tablet  8.1, TV 19.6

National 2025 individual use: internet 85.7%; smartphone 74.3%; PC 45.6%
Households owning a smartphone: 91.8%
```

## 9. Time pressure and timeouts: WCAG 2.2
- **Fetched:**
  - https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html
  - https://www.w3.org/WAI/WCAG22/Understanding/timeouts.html
- **Status:** VERIFIED.

```
SC 2.2.1 Timing Adjustable (A): at least one of
  turn off the limit
  adjust it over a range of at least 10x the default
  warn the user and give at least 20 s to extend with a simple action, extendable at least 10 times
  exceptions: real-time, essential, limit > 20 hours
Rationale (Understanding doc):
  "People who have cognitive or language limitations need more time to read and to understand"
  "20 seconds to hit 'any switch' is sufficient for almost all users including those with reduced motion"
  "Ten times the default was chosen based on clinical experience and other guidelines"
SC 2.2.6 Timeouts (AAA): warn of the inactivity duration that causes data loss,
  unless data is kept > 20 hours ("enables the user with disabilities and the aging community to start and finish a task")
```

**Implementation.**
- Flag any timeout under 10x the agent's (slowed) expected task time.
- Flag any warning with less than 20 s to respond.

The 20 s figure is a design threshold, not an empirical older-adult value.

**Gap:** I found no fetched empirical study of older adults' session-timeout failure rates.

## 10. Reading speed by age: MNREAD
- **Citation:** Calabrèse, Cheong, Cheung, He, Kwon, Mansfield, Subramanian, Yu & Legge 2016, "Baseline MNREAD measures for normally sighted subjects from childhood to old age," *IOVS* 57(8):3836–3843. DOI [10.1167/iovs.16-19580](https://doi.org/10.1167/iovs.16-19580).
- **Fetched:** abstract via OpenAlex; full text at https://pmc.ncbi.nlm.nih.gov/articles/PMC4961000/
- **Status:** VERIFIED.

```
Maximum reading speed (MRS), normally sighted, N = 645, ages 8–81:
  16–40 y: 200 ± 25 wpm
  81 y:    175 wpm
  the decline from 40 to 81 is "gradual"
Critical print size: 0.08 logMAR (8–23 y) -> 0.21 (68 y) -> 0.34 logMAR (81 y)
Reading acuity: −0.18 (16 y) -> −0.05 logMAR (81 y)

DERIVED linear interpolation, 200 wpm at 40 -> 175 wpm at 81 (−0.61 wpm/yr):
  65 y ≈ 185 wpm, 75 y ≈ 179 wpm, 85 y ≈ 173 wpm (85 is extrapolated)
```

Supporting result: Peñaloza et al. 2025 (*IOVS* 66(3):40, DOI [10.1167/iovs.66.3.40](https://doi.org/10.1167/iovs.66.3.40), VERIFIED-ABSTRACT) found MRS fell by 29 wpm in photopic light and 30 wpm in mesopic light (2 cd/m²) from age 20 to 80.

Note: MNREAD measures short sentences at optimal print size. Real-world reading of UI text is slower and depends on print size, so the critical print size shift matters for small fonts.

---

# HEARING

## 11. ISO 7029:2017 hearing threshold distribution by age and gender
- **Citation:** ISO 7029:2017, "Acoustics — Statistical distribution of hearing thresholds related to age and gender."
- **Fetched:** the official preview sample at https://cdn.standards.iteh.ai/samples/42916/a2207a1a6c474475a6db216c9a44983c/ISO-7029-2017.pdf. This contains clauses 4.2–4.4 and Tables 1–5.
- **Status:** VERIFIED, from the standard's own preview pages.
- **Licensing:** the standard is copyrighted. Before redistributing the coefficient tables in an open-source repository, check ISO's terms. An option is to ship code that loads the tables from a user-supplied file.

```
Formula (1), median threshold deviation from the 18-year-old median, in dB:
  ΔH_md,Y = α_md * (Y − 18)^β_md
  valid for Y = 18–80
  at 3–8 kHz, values for Y > 70 are informative only

Table 1
  f (Hz)   α_md male    α_md female   β_md male   β_md female
  125      2.50e-6      6.16e-4       3.841       2.451
  250      1.39e-4      3.98e-4       2.832       2.568
  500      4.59e-4      2.61e-4       2.537       2.708
  750      5.70e-4      2.25e-4       2.512       2.775
  1000     7.02e-4      2.21e-4       2.494       2.805
  1500     1.09e-3      2.53e-4       2.446       2.813
  2000     1.56e-3      3.12e-4       2.404       2.792
  3000     2.54e-3      4.88e-4       2.350       2.728
  4000     3.40e-3      7.37e-4       2.325       2.660
  6000     4.53e-3      1.47e-3       2.315       2.539
  8000     5.06e-3      2.53e-3       2.328       2.439

Distribution around the median: two half-Gaussians
  s_u (upper half, Q ≤ 0.5) and s_l (lower half, Q ≥ 0.5)
  s = γ0 + γ1(Y−18) + γ2(Y−18)² + γ3(Y−18)³ + γ4(Y−18)⁴ + γ5(Y−18)⁵
  ΔH_Q,Y = ΔH_md,Y + k*s_u   for 0.05 ≤ Q ≤ 0.50
  ΔH_Q,Y = ΔH_md,Y + k*s_l   for 0.50 ≤ Q ≤ 0.95
  k = standard-normal multiplier (ISO Table A.1); tails reliable only for 0.05 ≤ Q ≤ 0.95

Table 2, γ for s_u, males
  f     γ0    γ1     γ2         γ3        γ4         γ5
  125   4.63  0.645  -8.85e-2   3.69e-3   -5.98e-5   3.39e-7
  250   5.27  0.710  -9.13e-2   3.64e-3   -5.74e-5   3.22e-7
  500   4.98  0.751  -9.20e-2   3.68e-3   -5.84e-5   3.28e-7
  750   4.65  0.733  -8.81e-2   3.59e-3   -5.76e-5   3.24e-7
  1000  4.42  0.714  -8.54e-2   3.57e-3   -5.82e-5   3.29e-7
  1500  4.14  0.679  -8.04e-2   3.52e-3   -5.89e-5   3.35e-7
  2000  4.10  0.632  -7.53e-2   3.46e-3   -5.94e-5   3.40e-7
  3000  4.29  0.530  -6.28e-2   3.09e-3   -5.37e-5   2.95e-7
  4000  4.68  0.455  -5.52e-2   2.95e-3   -5.30e-5   2.92e-7
  6000  5.61  0.363  -4.72e-2   2.92e-3   -5.58e-5   3.12e-7
  8000  6.62  0.291  -4.16e-2   2.92e-3   -5.85e-5   3.33e-7

Table 3, γ for s_l, males
  125   3.34  0.131  -2.02e-2   1.12e-3   -2.28e-5   1.57e-7
  250   3.32  0.230  -2.54e-2   1.20e-3   -2.27e-5   1.46e-7
  500   3.43  0.362  -4.11e-2   1.87e-3   -3.44e-5   2.21e-7
  750   3.60  0.384  -4.43e-2   1.98e-3   -3.55e-5   2.22e-7
  1000  3.77  0.363  -4.19e-2   1.82e-3   -3.14e-5   1.89e-7
  1500  3.93  0.365  -4.22e-2   1.79e-3   -2.96e-5   1.70e-7
  2000  4.01  0.387  -4.47e-2   1.87e-3   -3.02e-5   1.69e-7
  3000  4.11  0.405  -4.56e-2   1.86e-3   -2.83e-5   1.46e-7
  4000  4.09  0.439  -4.78e-2   1.92e-3   -2.84e-5   1.40e-7
  6000  4.01  0.497  -4.97e-2   1.93e-3   -2.67e-5   1.18e-7
  8000  3.90  0.559  -5.62e-2   2.40e-3   -3.92e-5   2.29e-7

Table 4, γ for s_u, females
  125   5.05  0.400  -4.60e-2   1.73e-3   -2.75e-5   1.71e-7
  250   5.01  0.481  -4.88e-2   1.80e-3   -2.81e-5   1.67e-7
  500   4.68  0.510  -5.16e-2   1.95e-3   -3.07e-5   1.77e-7
  750   4.45  0.511  -5.25e-2   2.03e-3   -3.18e-5   1.81e-7
  1000  4.34  0.492  -5.15e-2   2.03e-3   -3.18e-5   1.78e-7
  1500  4.23  0.479  -5.12e-2   2.07e-3   -3.26e-5   1.80e-7
  2000  4.26  0.456  -4.91e-2   2.01e-3   -3.16e-5   1.70e-7
  3000  4.36  0.476  -5.15e-2   2.19e-3   -3.51e-5   1.91e-7
  4000  4.61  0.477  -5.07e-2   2.19e-3   -3.51e-5   1.88e-7
  6000  5.22  0.483  -4.83e-2   2.13e-3   -3.39e-5   1.74e-7
  8000  5.84  0.516  -4.89e-2   2.18e-3   -3.49e-5   1.77e-7

Table 5, γ for s_l, females
  125   3.64  0.047   2.28e-3  -6.68e-5   -8.72e-7   2.30e-8
  250   3.11  0.226  -7.71e-3   9.83e-5   -7.11e-7   9.02e-9
  500   2.98  0.338  -1.74e-2   3.53e-4   -2.78e-6   1.01e-8
  750   3.03  0.378  -2.24e-2   5.20e-4   -4.60e-6   1.50e-8
  1000  3.15  0.382  -2.39e-2   5.62e-4   -4.60e-6   9.87e-9
  1500  3.32  0.387  -2.64e-2   6.71e-4   -5.76e-6   1.07e-8
  2000  3.47  0.392  -2.84e-2   7.79e-4   -7.35e-6   1.71e-8
  3000  3.69  0.392  -2.96e-2   8.44e-4   -7.55e-6   8.16e-9
  4000  3.84  0.402  -3.17e-2   9.99e-4   -1.08e-5   2.99e-8
  6000  4.04  0.403  -3.15e-2   1.06e-3   -1.21e-5   3.44e-8
  8000  4.15  0.413  -3.01e-2   1.00e-3   -9.97e-6   8.74e-9
```

Table extraction check: the `-layout` text of Tables 3 and 5 was garbled in a few rows (125–500 Hz). The values above come from a second, column-wise extraction (pypdf), which was unambiguous. Unit-test the code against the printed standard if possible.

Median threshold shift, DERIVED by evaluating Formula (1) (`python3`, script in the session scratchpad):

```
dB HL relative to the 18-year-old median
f (Hz)   M65   F65   M75   F75   M85*  F85*
125      6.6   7.7  13.9  12.4  25.8  18.4
250      7.6   7.8  13.1  12.9  20.6  19.5
500      8.0   8.8  13.1  14.8  19.7  23.0
1000    10.4  10.8  16.8  18.6  25.2  29.3
2000    16.3  14.5  26.0  24.9  38.3  39.1
3000    21.6  17.8  34.0  30.1  49.7  46.8
4000    26.2  20.7  41.1  34.5  59.9  53.1
6000    33.7  25.9  52.6  42.2  76.5  63.6
8000    39.5  30.3  61.9  48.5  90.2  71.9

* 85 is outside the 18–80 validity range (extrapolated). The 75 values at ≥3 kHz are informative only.
```

**Implementation.**
- Build a per-band audiogram from the gender-averaged medians.
- Apply it as a frequency-dependent attenuation filter (high-shelf / graded EQ) to app audio.
- Optionally sample individual audiograms with the two half-Gaussian spread to represent the Q = 0.1–0.9 range of the population.
- Treat 85 as a separate, flagged extrapolation.

### Speech-in-noise and captions

| Value | Source | Status |
|---|---|---|
| Longitudinal SRT in noise rose **0.18 dB/year** overall; **0.13 to 0.27 dB/year** across four decade ranges (N = 1,298, aged 57–93, LASA) | Pronk et al. 2013, as cited in Dubno 2015, *Am J Audiol* 24(2):84–87, DOI [10.1044/2015_AJA-14-0052](https://doi.org/10.1044/2015_AJA-14-0052) (fetched PMC4610266) | SECONDARY |
| Older (60–74) normal-ish-hearing adults needed about 2 dB higher SNR than younger groups for 50% sentence recognition (HINT, noise front) | Mukari, Wahat & Mazlan 2014, *Korean J Audiol* 18(3):112–118, DOI [10.7874/kja.2014.18.3.112](https://doi.org/10.7874/kja.2014.18.3.112) (fetched PMC4280752) | VERIFIED |
| SRT worsens 0.35–0.47 dB/decade (stationary noise) and 0.8–1.8 dB/decade (fluctuating noise) in normal-hearing adults (German OLSA, N = 96) | Search snippet; primary paper not identified | UNVERIFIED |
| WCAG 2.2 SC 1.2.2 Captions (Prerecorded, A): captions for all prerecorded audio in synchronized media. SC 1.4.7 (AAA): background sounds at least 20 dB below foreground speech, or none, or can be turned off. | https://www.w3.org/TR/WCAG22/ | VERIFIED |

**Implementation.**
- Apply the ISO audiogram filter.
- Add a speech-in-noise penalty of about +2 dB SNR for ages 60–74 (Mukari), plus 0.13–0.27 dB/yr from then on (Pronk, SECONDARY). 75 and 85 values are ASSUMPTION.
- Report a finding whenever audio-only information lacks captions or text, or when background audio is less than 20 dB below speech.

---

# PRIOR ART

## A. Validating simulated or modelled older users against real older users

| Work | Finding | Status |
|---|---|---|
| Jastrzembski & Charness 2007 (DOI 10.1037/1076-898X.13.4.224) | Older-adult MHP parameters (1c). GOMS/KLM models validated against 20 younger (M 20) and 20 older (M 69) users on two mobile-phone tasks; R = 0.99 at aggregate level. **The most directly relevant precedent.** | VERIFIED |
| John & Jastrzembski 2010, "Exploration of costs and benefits of predictive human performance modeling for design," ICCM 2010 (https://iccm-conference.neocities.org/2010/proceedings/papers/John.pdf) | CogTool variants vs GOMS-MHP vs empirical younger/older phone data, dialing task (abs. avg % error): CogTool out-of-the-box 169.9%; CogTool+KLM 44.1%; +RatioThink (older "think" = 1.5x, 1.8 s vs 1.2 s) 36.0%; +ExtremePractice 15.5%; +OlderWMcapacity 5.0%; GOMS-MHP 0.6%. A uniform 1.5x older multiplier over-predicted older dialing by about 22–33%. Adding older-adult WM capacity brought error down to about 5%. | VERIFIED |
| Trewin, John, Richards, Sloan, Hanson, Bellamy 2012, "Age-specific predictive models of human performance," CHI EA, DOI [10.1145/2212776.2223787](https://doi.org/10.1145/2212776.2223787) | Target-acquisition model using published parameters. The younger model was within 3.2% of younger data; **the older model over-estimated older users' mean times by 34.6%**. The authors point to device type and error-avoidance strategy. | VERIFIED-ABSTRACT |
| Huang 2025, "Evaluating the trustworthiness of AI personas in paired usability testing: a mixed-methods study with Looma.ai," DOI [10.1145/3788149.3788233](https://doi.org/10.1145/3788149.3788233) | 10 students paired with LLM "twins": 75.3% correlation in attitudinal change, 92% theme overlap, moderate-high navigation similarity. **The agents underestimated cognitive load and frustration.** Not older adults. | VERIFIED-ABSTRACT |
| Lu et al. 2025, "UXAgent: an LLM agent-based usability testing framework for web design," CHI EA, DOI [10.1145/3706599.3719729](https://doi.org/10.1145/3706599.3719729) (https://arxiv.org/pdf/2502.12561) | Generates thousands of simulated users. Evaluation was heuristic with 5 UX researchers only; no fidelity test against humans. | VERIFIED-ABSTRACT |
| Chowdhury, Wu, Rahmani & Yilmaz 2026, "Automatic multimodal UX improvement recommendations from LLM agent user simulations" (AMUSER), arXiv 2609.22971 | Recommendation quality NDCG@3 0.758 vs 0.359 for text-only simulation. A search snippet claimed an "Older User" persona (70s) and an n=27 comparison; **this was not visible in the abstract**. | VERIFIED-ABSTRACT for NDCG. The older-persona claim is UNVERIFIED. |

**Takeaways for our validation study:**
1. Published age parameters plus a uniform slowing factor tend to **over-predict** older users' times by about 20–35%. Older users trade speed for accuracy and use different strategies.
2. Modelling WM capacity and strategy changes reduced error to about 5%.
3. LLM personas reproduce task structure but under-represent frustration and cognitive load.

Our validation study should report, per task:
- time error;
- error-type distribution (slips, misses, timeouts, icon misinterpretation);
- and subjective-load error;
not just completion rate.

## B. Physical aging suits and software simulators

| Tool | Description | URL | Status |
|---|---|---|---|
| **AGNES** (Age Gain Now Empathy System), MIT AgeLab, in use since 2006 | "Calibrated to approximate the motor, visual, flexibility, dexterity and strength of a person in their mid-70s". Neck collar, elastic bands, knee and wrist restraints, yellow glasses, earplugs, gloves, foam-platform shoes. | https://agelab.mit.edu/methods/agnes-age-gain-now-empathy-system | VERIFIED |
| **Third Age Suit**, Loughborough University with Ford (from 1994) | Full-body suit for car designers: stiffened joints, neck brace, vest, vision-distorting glasses. Credited with influencing the Ford Focus. Now part of Loughborough's "Think Human" exhibition. | https://lboro.ac.uk/news-events/news/2024/june/think-human/ | SECONDARY (press and news) |
| **GERT** (GERontologic Test suit), Produkt + Projekt Wolfgang Moll | Modular: weighted vest, wrist and ankle weights, elbow and knee wraps, cervical collar, gloves, ear defenders, glasses. Claims of a 30–40-year age equivalence are not validated (Vieweg & Schaefer 2020). | Manual: https://cdn.shopify.com/s/files/1/0450/6330/7413/files/gert-manual.pdf | SECONDARY |
| **Cambridge Simulation Glasses**, Inclusive Design Toolkit (University of Cambridge EDC) | Stacked pairs approximate distance acuity: 1–2 pairs ≈ 20/40 or better; 3 ≈ 20/60; 4 ≈ 20/110; 6 ≈ 20/400. General blur, not a specific pathology. | https://www.inclusivedesigntoolkit.com/csg/csg.html | VERIFIED |
| **Cambridge Simulation Gloves** | Plastic strips restrict finger and thumb movement, reducing grip strength and gross dexterity. They do *not* simulate tremor, pain, pinch weakness or tactile loss. Touchscreen typing stays relatively easy. | https://www.inclusivedesigntoolkit.com/gloves/gloves.html | VERIFIED |
| **Cambridge Impairment Simulator software** (Windows) | Applies vision impairments (e.g. glaucoma, AMD) to images or to any running program. Plays audio with simulated hearing impairment; the model is not specified. | https://www.inclusivedesigntoolkit.com/simsoftware/simsoftware.html | VERIFIED |
| **Exclusion calculator** (Cambridge EDC) | Estimates the share of the population excluded by a product's capability demands (vision, hearing, thinking, dexterity, reach, mobility). Based on the UK ONS 1996/97 Disability Follow-up Survey. | Toolkit path `/tools_exclusion/`; the old `exclusioncalc.html` URL returned 404 | SECONDARY for the data source; URL partially verified |
| **SD&C Parkinson Tremor Simulation Set / Dittmann TEN 250** | TENS-induced tremor at 4 Hz, used by Dunlop & MacKenzie 2026 (item 3c) | — | VERIFIED via that paper |

**Positioning.** The physical suits and the Cambridge tools simulate *perception and motor* limits for human designers. They do not perturb an automated agent, and they do not simulate cognition (time, memory, icon familiarity). Most suit claims ("adds 30 years", "mid-70s") are calibration assertions with little published validation. CogTool and KLM-for-older-adults (A) are the closest prior art for automated, validated older-user prediction.

---

# Parameter sheet (draft starting values for the simulator)

Every row cites the sections above. Values for ages 75–85 are mostly extrapolations and are flagged ASSUMPTION. Calibrate them in the validation study.

```yaml
# age-anything draft defaults (2026-12-12)
motor:
  fitts_slope_multiplier:      {65: 1.4, 75: 1.6, 85: 1.8}   # 1a 1.40 (78y), 1c 1.75 (>60); 85 = ASSUMPTION
  fitts_intercept_add_ms:      {65: 100, 75: 250, 85: 400}   # 1b +395 ms at 80y; others ASSUMPTION
  mouse_vs_young_MT_ratio:     2.05                          # 1d desktop (61–86y)
  touch_vs_young_MT_ratio:     1.61                          # 1d touch (61–86y)
  touch_bias_mm:               {x: +2.0, y: +0.3}            # 2b right-handed; mirror for left
  touch_sd_mm:                 {65: 1.6, 75: 2.5, 85: 3.8}   # 2b range 1.5–3.8 (60s–70s); band mapping = ASSUMPTION
  young_sigma_a_mm:            1.5                           # 2a
  min_target_mm_flag:          {tap: 14, swipe: 17.5, button_row: 16.5, preferred: 19.05, spacing: 3.2-12.7}  # 2c 2d
  slip_on_release_mm:          {mean: 2.5, sd: 1.5, p90: 5.3}  # 2g (pen); apply to mouse up/down too
  double_click_interval_ms:    {young: 152, old: 234}        # 3d (old = 64y)
  double_click_move_error_rate_per_trial: {young: 0.06, old: 0.11}  # 3d, 5 px tolerance
  tap_contact_ms:              {mean: 110, sd: 60}           # 2b; long-press misfire if > OS threshold
  tremor_freq_hz:              {physiological: 8-12, ET: 4-12, cursor_mean_50plus: 6.9}  # 3a
  tremor_prevalence_ET:        {65plus: 0.058, per_decade_multiplier: 1.74}  # 3a
cognition:
  slowing_factor:              {lexical: 1.5, nonlexical: 2.0}  # 5 (65–75 y); 85 = ASSUMPTION ×1.2
  hick_ms:                     {young: [316.7, 76.9], old: [396.5, 134.9]}  # 5 [intercept, slope/bit]
  dual_task_cost_ms:           {young: 105, old: 216}         # 7
  wm_chunks:                   {young: 4, 65: 3.5, 75: 3, 85: 2.5}  # 6; bands = ASSUMPTION
  reading_wpm_max:             {young: 200, 65: 185, 75: 179, 85: 173}  # 10 (interpolated)
  icon_interpretation_p:       {young_unlabelled: 0.52, old_unlabelled: 0.38, old_labelled: 0.71}  # 8a
  timeout_flag:                {min_extend_window_s: 20, min_adjust_factor: 10}  # 9
hearing:
  iso7029_median: see section 11 (Formula 1, Table 1)
  sin_snr_penalty_db:          {65: 2.0, 75: 4.0, 85: 6.0}   # 60–74 = +2 dB (Mukari); 75/85 = ASSUMPTION with +0.13–0.27 dB/yr (Pronk, SECONDARY)
```

# Open gaps (worth measuring in our own validation study)

1. Mouse Fitts throughput by age in ISO 9241-9 bits/s (Hertzum & Hornbæk 2010 is paywalled).
2. Smith et al. 1999 drag and click numbers (paywalled).
3. Touch endpoint SD for people aged 80+.
4. Older-adult recognition of the hamburger, kebab and share icons (no peer-reviewed age-split data found).
5. Physiological tremor displacement in mm by age (Birmingham 1985 values are in page images only).
6. Per-decade WM span means (Park 2002, Bopp & Verhaeghen 2005 are paywalled).
7. Empirical timeout-failure rates for older adults.
8. Every 85-year value is an extrapolation: ISO 7029 stops at 80, and MNREAD at 81.
