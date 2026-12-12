# Vision-science reference for `age-anything`

Compiled 2026-12-12. This is a design/research tool, not a medical one. It simulates how typical older adults (age bands 65/75/85) see screens. It does not diagnose anyone.

## Status legend (read this first)

| Tag | Meaning |
|---|---|
| **VERIFIED (primary)** | I read the numbers myself in fetched text of the original paper, standard or official page. |
| **VERIFIED (secondary)** | I read the numbers in fetched text of a secondary source: a review, a thesis chapter, or a published open-source implementation that cites the primary. The primary itself could not be fetched (paywall, or a 403 from the publisher). Where possible I cross-checked against a second independent source; those cross-checks are noted. |
| **DERIVED** | I computed it from the verified formulas below (script: `research` work, see "Derived numbers" notes). It is reproducible but not published as such. |
| **UNVERIFIED** | Not read in any fetched text, so treat as a placeholder. Typical cause: from memory, or a paywalled table. |

Publisher sites that refused fetching (HTTP 403/503) included jov.arvojournals.org, escholarship.org (PDF) and humansystems.arc.nasa.gov. PubMed abstracts were fetched through NCBI E-utilities, and PMC full texts through E-utilities `efetch db=pmc`.

---

## 1. Crystalline lens optical density vs age and wavelength ("lens yellowing")

### Sources
1. **Pokorny J, Smith VC, Lutze M (1987). "Aging of the human lens." *Applied Optics* 26(8):1437–1440. DOI 10.1364/AO.26.001437.**
   - Abstract fetched at https://opg.optica.org/abstract.cfm?URI=ao-26-8-1437. It states: "average lens density increases linearly at 400 nm by 0.12 density unit per decade between the ages of 20 and 60 and by 0.40 density unit per decade above age 60."
   - Table I (TL1, TL2) was not fetched from the primary. It was read from the published implementation in the SFU *Individual Cone Fundamentals* MATLAB toolbox (Forsythe & Funt, AGPL): https://raw.githubusercontent.com/sfu-cs-vision-lab/individual-cmfs-matlab/main/toolbox/Pokorny1987LensTemplate.m
   - The formula is also printed as Eq. (2) in Mantiuk & Ramponi (author PDF, see §4): https://www.cl.cam.ac.uk/~rkm38/pdfs/mantiuk2017age_vdp.pdf
   - Cross-check: TL1(400) = 0.600 gives 0.02 × 0.600 × 10 = 0.12/decade and 0.0667 × 0.600 × 10 = 0.40/decade. Both match the abstract exactly.
2. **CIE 170-1:2006 version of the same two-component model** (slightly different templates, rescaled to the Stockman–Sharpe lens). Read from Psychtoolbox-3 `LensTransmittance.m` and the data files `den_lens_cie_1.mat` / `den_lens_cie_2.mat`, at https://github.com/Psychtoolbox-3/Psychtoolbox-3, path `Psychtoolbox/PsychColorimetricData/`. Cross-check: CIE components summed at 400 nm (0.6618 + 1.1031 = 1.7649) equal the Stockman–Sharpe–Fach lens density at 400 nm (1.7649) in the same toolbox and on CVRL (http://www.cvrl.org/database/text/maclens/lensss.htm).
3. **van de Kraats J, van Norren D (2007). "Optical density of the aging human ocular media in the visible and the UV." *JOSA A* 24(7):1842–1857. DOI 10.1364/JOSAA.24.001842.** The primary was not fetchable. Eq. 8 and the Table 6 constants were read from the SFU toolbox implementation, which cites equation and table numbers: https://raw.githubusercontent.com/sfu-cs-vision-lab/individual-cmfs-matlab/main/toolbox/VanDeKraatsVanNorren2007LensTemplate.m
4. Supporting: **Werner JS, Schefrin BE (1993) *JOSA A* 10(7):1509** (PMID 8350147, abstract fetched): achromatic loci do not change significantly with age (11–78 y), giving x,y = 0.31,0.31. **Delahunt PB, Webster MA, Ma L, Werner JS (2004) *Vis Neurosci* 21:301** (PMID 15518204, abstract fetched): after cataract surgery the white point shifts "yellow" and only gradually, and never fully, renormalizes over months. Implication: older people do not see the world as yellow-tinted; long-term adaptation largely renormalizes white.

### Formulas
```text
# Pokorny, Smith & Lutze 1987 (also CIE 170-1:2006 with CIE templates)
# D(λ, A) = optical density (log10 units), small pupil (<3 mm); A = age in years, valid 20–80
D(λ, A) = TL1(λ) * [1 + 0.02  * (A - 32)]        + TL2(λ)     for 20 <= A <= 60
D(λ, A) = TL1(λ) * [1.56 + 0.0667 * (A - 60)]    + TL2(λ)     for 60 <  A <= 80
T(λ, A) = 10^(-D(λ, A))
# open pupil (>7 mm): multiply D by 0.86 (Pokorny footnote, per SFU toolbox) or 0.86207 (CIE 170-1, per Psychtoolbox)

# Pokorny Table I (32-year-old, small pupil), 400–650 nm in 10 nm steps:
λ   : 400   410   420   430   440   450   460   470   480   490   500   510   520   530   540   550   560   570   580   590   600   610   620   630   640   650
TL1 : .600  .510  .433  .377  .327  .295  .267  .233  .207  .187  .167  .147  .133  .120  .107  .093  .080  .067  .053  .040  .033  .027  .020  .013  .007  .000
TL2 : 1.000 .583  .300  .116  .033  .005  0 ... (0 from 460 nm on)

# CIE 170-1:2006 components (Psychtoolbox den_lens_cie_1/2), 10 nm samples:
λ    : 400    410    420    430    440    450    460    470    480    490    500    510    520    530    540    550    560    570    580    590    600    610    620    630    640    650    660+
C1   : .6618  .5307  .4277  .3729  .3100  .2585  .2279  .2046  .1834  .1675  .1537  .1378  .1230  .1102  .0986  .0859  .0742  .0615  .0488  .0381  .0297  .0223  .0170  .0117  .0053  .0032  0
C2   : 1.1031 .6067  .2963  .1147  .0313  .0044  0 ...

# van de Kraats & van Norren 2007, Eq. 8 (TOTAL ocular media, excluding macular pigment), λ in nm, valid 300–700 nm
dRL = 0.446 (field <= 3°) or 0.225 (field > 3°)
D(λ,A) = (dRL + 0.000031 A²) * (400/λ)^4
       + 14.19 * 10.68 * exp(-[0.057 (λ-273)]²)
       + (0.998 - 0.000063 A²) * 2.13  * exp(-[0.029 (λ-370)]²)
       + (0.059 + 0.000186 A²) * 11.95 * exp(-[0.021 (λ-325)]²)
       + (0.016 + 0.000132 A²) * 1.43  * exp(-[0.008 (λ-325)]²)
       + 0.111
```

### Ranges and uncertainty
- Inter-individual spread in lens density is large. Pokorny notes the model gives *average* density. The ±SD is in the primary paper and is **UNVERIFIED** here.
- Pokorny/CIE are not defined above 80 y. For age 85 use van de Kraats (no upper limit stated; its fit data run to about age 75), or extrapolate Pokorny (factor 3.23) with a warning.
- The two models differ in absolute level because vdK&vN is total media, including a neutral 0.111 term and Rayleigh scatter. For simulation, use **differences** D(λ,A) − D(λ,Aref).

### Validation reference data (DERIVED from the verified formulas)
Lens optical density by age (Pokorny 1987 / small pupil):

| λ (nm) | 25 y | 32 y | 45 y | 65 y | 75 y | 80 y |
|---|---|---|---|---|---|---|
| 400 | 1.516 | 1.600 | 1.756 | 2.136 | 2.536 | 2.736 |
| 420 | 0.672 | 0.733 | 0.846 | 1.120 | 1.409 | 1.553 |
| 440 | 0.314 | 0.360 | 0.445 | 0.652 | 0.870 | 0.979 |
| 460 | 0.230 | 0.267 | 0.336 | 0.506 | 0.684 | 0.773 |
| 480 | 0.178 | 0.207 | 0.261 | 0.392 | 0.530 | 0.599 |
| 500 | 0.144 | 0.167 | 0.210 | 0.316 | 0.428 | 0.483 |
| 520 | 0.114 | 0.133 | 0.168 | 0.252 | 0.341 | 0.385 |
| 540 | 0.092 | 0.107 | 0.135 | 0.203 | 0.274 | 0.310 |
| 560 | 0.069 | 0.080 | 0.101 | 0.151 | 0.205 | 0.232 |
| 580 | 0.046 | 0.053 | 0.067 | 0.100 | 0.136 | 0.153 |
| 600 | 0.028 | 0.033 | 0.042 | 0.062 | 0.084 | 0.096 |
| 620 | 0.017 | 0.020 | 0.025 | 0.038 | 0.051 | 0.058 |
| 640 | 0.006 | 0.007 | 0.009 | 0.013 | 0.018 | 0.020 |
| ≥660 | 0 | 0 | 0 | 0 | 0 | 0 |

Unit tests to assert:
- Pokorny, 400 nm: 1.600 at age 32 and 1.936 at age 60. The SFU code comments give exactly these values.
- Pokorny slope at 400 nm: +0.12 per decade for 20–60 and +0.40 per decade above 60 (abstract).

van de Kraats & van Norren 2007 total-media density (small field), DERIVED:

| λ | 25 | 32 | 45 | 65 | 75 | 85 |
|---|---|---|---|---|---|---|
| 400 | 1.808 | 1.922 | 2.208 | 2.837 | 3.237 | 3.694 |
| 450 | 0.465 | 0.501 | 0.591 | 0.790 | 0.917 | 1.062 |
| 500 | 0.321 | 0.337 | 0.376 | 0.463 | 0.518 | 0.581 |
| 550 | 0.247 | 0.253 | 0.269 | 0.305 | 0.327 | 0.353 |
| 600 | 0.204 | 0.207 | 0.215 | 0.231 | 0.242 | 0.254 |
| 700 | 0.161 | 0.162 | 0.165 | 0.173 | 0.177 | 0.183 |

Transmittance relative to a 25-year-old, T_rel = 10^-(D(A) − D(25)), DERIVED:

| λ | Pokorny 65 | Pokorny 75 | Pokorny 80 | vdK 65 | vdK 75 | vdK 85 |
|---|---|---|---|---|---|---|
| 400 | 0.240 | 0.095 | 0.060 | 0.094 | 0.037 | 0.013 |
| 440 | 0.459 | 0.278 | 0.216 | 0.414 | 0.293 | 0.198 |
| 480 | 0.611 | 0.445 | 0.379 | 0.631 | 0.527 | 0.430 |
| 520 | 0.729 | 0.594 | 0.536 | 0.797 | 0.729 | 0.659 |
| 560 | 0.827 | 0.731 | 0.688 | 0.894 | 0.855 | 0.814 |
| 600 | 0.924 | 0.879 | 0.857 | 0.939 | 0.916 | 0.891 |
| 640 | 0.983 | 0.973 | 0.968 | 0.959 | 0.943 | 0.926 |
| 700 | 1.000 | 1.000 | 1.000 | 0.973 | 0.962 | 0.951 |

**Cone-excitation attenuation for a D65 white** relative to age 25 (DERIVED). Computed as T_X = Σ D65(λ)·x̄(λ)·T_rel(λ) / Σ D65(λ)·x̄(λ), with x̄ ∈ {L, M, S} from the Stockman–Sharpe 2° fundamentals (CVRL `linss2_10e_5.csv`) and D65 from CVRL `Illuminantd65.csv`, 400–700 nm at 5 nm:

| Age | L | M | S | Model |
|---|---|---|---|---|
| 45 | 0.926 | 0.903 | 0.759 | Pokorny |
| 65 | 0.826 | 0.773 | 0.496 | Pokorny |
| 75 | 0.737 | 0.661 | 0.322 | Pokorny |
| 80 | 0.697 | 0.613 | 0.260 | Pokorny |
| 65 | 0.867 | 0.825 | 0.472 | vdK&vN |
| 75 | 0.824 | 0.769 | 0.360 | vdK&vN |
| 85 | 0.778 | 0.713 | 0.268 | vdK&vN |

No source I fetched publishes ready-made sRGB transmittances; the table above is my own computation.

### How to implement
1. **Preferred:** work spectrally. Take the display primaries' SPDs (measured, or typical sRGB-like LCD/OLED SPDs). Compute each primary's LMS with `10^-(D(λ,A)−D(λ,25))` applied. That gives a 3×3 matrix linear-sRGB → age-LMS. Mantiuk & Ramponi (§4) did exactly this inside HDR-VDP: "The model from Equation 2 is used to find the corrected transformation from the input colors space of N-primaries … into the response of cones (L, M and S) and rods."
2. **Cheap approximation:** linear sRGB → XYZ → LMS (Stockman–Sharpe or HPE), then von-Kries-scale by the (T_L, T_M, T_S) factors in the table above.
3. **Adaptation (important for honest output):** apply a von Kries renormalization so that the display white stays white (Werner & Schefrin 1993; Delahunt et al. 2004). After renormalization the perceptual result is not a "yellow tint". It is a loss of retinal illuminance (about 25–35% on L/M at 75 y) plus reduced short-wave and blue–yellow contrast, especially for dark-blue-on-black and blue-vs-purple pairs. Offer the un-adapted "yellow filter" view only as an explicit, labelled "physical filter (not perceived)" debug mode.
4. Mantiuk & Ramponi found that the lens effect on *achromatic* CSF is "almost negligible at the photopic levels" (107 cd/m²) and strong at 0.107 cd/m². Most of the impact is therefore chromatic (S-cone) plus dim-light sensitivity.

**Status:** Pokorny formula and table: VERIFIED (secondary), cross-checked against the primary abstract and Mantiuk Eq. 2. CIE 170-1 components: VERIFIED (secondary). vdK&vN Eq. 8: VERIFIED (secondary, single implementation; primary not fetched). Tables of derived values: DERIVED.

---

## 2. Pupil diameter vs age and luminance (Watson & Yellott 2012)

### Sources
- **Watson AB, Yellott JI (2012). "A unified formula for light-adapted pupil size." *J Vision* 12(10):12, 1–16. DOI 10.1167/12.10.12.** The primary PDF could not be fetched (403/503). The formula was read in three independent fetched secondary sources:
  1. ISETCam `humanPupilSize.m`: https://raw.githubusercontent.com/ISET/isetcam/main/human/humanPupilSize.m
  2. Mantiuk & Ramponi, Eqs. 3–5 (author PDF above). Note: their printed Eq. 3 omits the leading "D_sd +" term, which is a typo.
  3. Joulan, Brémond, Hautière (2015) *Sci World J* 2015:625034, Eqs. 8–9, PMC4453283, DOI 10.1155/2015/625034.
- Independent numeric check: Strasburger et al. 2018 (PMC5946648), Fig. 6 caption: "pupil size … expected for a 40-year-old subject watching a field of 28° diameter at 100 cd/m² … (following Watson & Yellot, 2012)" = **3.34 mm**. My implementation gives **3.338 mm**.
- Age data underlying the formula: Winn B, Whitaker D, Elliott DB, Phillips NJ (1994), *IOVS* 35:1132. Per Mantiuk: 91 subjects aged 17–83 at 9, 44, 220, 1100 and 4400 cd/m². The per-luminance slopes are UNVERIFIED (paper not fetched).

### Formula
```text
L  = luminance (cd/m²), a = adapting field area (deg²), y = age (years), e = number of eyes (1 or 2)
M(e) = 1.0 if e == 2 else 0.1            # monocular effect (ISETCam: me = 0.1 for one eye, 1 for two)
F  = L * a * M(e)                         # effective corneal flux density (cd·m⁻²·deg²)
D_SD(F) = 7.75 - 5.75 * [ (F/846)^0.41 / ((F/846)^0.41 + 2) ]          # Stanley & Davies 1995
D_U(L,a,y,e) = D_SD(F) + (y - y0) * (0.02132 - 0.009562 * D_SD(F)),  y0 = 28.58
# Retinal illuminance (Troland) = L * π d²/4 (d in mm). Barten's Stiles–Crawford-corrected
# version (from Joulan 2015, Eq. 11): E = (π d²/4) L [1 - (d/9.7)² + (d/12.4)⁴]
```

### Reference values (DERIVED). Binocular, 30° diameter field (a = 707 deg²)

| Age | 1 cd/m² | 10 | 50 | 100 | 250 | 500 |
|---|---|---|---|---|---|---|
| 25 | 6.05 | 4.70 | 3.79 | 3.45 | 3.08 | 2.85 |
| 45 | 5.35 | 4.25 | 3.50 | 3.23 | 2.92 | 2.73 |
| 65 | 4.64 | 3.79 | 3.21 | 3.00 | 2.77 | 2.62 |
| 75 | 4.29 | 3.56 | 3.07 | 2.89 | 2.69 | 2.56 |
| 85 | 3.93 | 3.33 | 2.92 | 2.77 | 2.61 | 2.51 |

Pupil-area (troland) ratio, old vs 25: at 75 y it is 0.50 at 1 cd/m², 0.70 at 100 cd/m² and 0.81 at 500 cd/m². Combined with lens attenuation at 75 y (about 0.74 L / 0.66 M), retinal illuminance for a white page at 100 cd/m² is roughly 0.5× that of a 25-year-old (DERIVED). Mantiuk & Ramponi report "2.5 mm reduction in the diameter and 65% reduction in retinal illuminance between 24 and 73 year age groups for low luminance" (VERIFIED, secondary).

### Implementation notes
- Use the **adapting** luminance and field: the screen plus surround, not a single glyph. Phone in a dim room means a small bright field (pupil larger than with a desktop in an office). Outdoors, use scene luminance.
- Age term fit range: Winn data 17–83 y. Age 85 is a slight extrapolation.
- Pupil size feeds into (a) defocus blur diameter (§3), (b) retinal illuminance, and through it CSF at low luminance (§4).

**Status:** VERIFIED (secondary, three independent sources plus a numeric check against Strasburger 2018).

---

## 3. Accommodation, near point, defocus and blur

### Sources
- **Hofstetter (1950) formulas**, as quoted on Wikipedia "Amplitude of accommodation" (fetched): average = 18.5 − 0.30·age, minimum = 15 − 0.25·age, maximum = 25 − 0.40·age (diopters). The same page says accommodation "decreases to about 1 dioptre at the age of 70" (Duane). **VERIFIED (secondary, tertiary source).** The original Hofstetter paper was not fetched.
- **Anderson HA, Stuebing KK (2014). "Subjective vs objective accommodative amplitude: preschool to presbyopia." *Optom Vis Sci* 91(11):1290. DOI 10.1097/OPX.0000000000000402, PMC4300538.** Table 1 was fetched. **VERIFIED (primary).**
- **Strasburger H, Bach M, Heinrich SP (2018). "Blur Unblurred—A Mini Tutorial." *i-Perception* 9(2). DOI 10.1177/2041669518765850, PMC5946648.** Blur-disk formula and the Blendowske acuity model. **VERIFIED (primary).**

### Anderson & Stuebing 2014, Table 1 (monocular amplitude, D, mean ± SD)

| Age | n | Objective (proximal) | Objective (minus-lens) | Subjective push-up |
|---|---|---|---|---|
| 31–35 | 25 | 5.27 ± 0.75 | 4.94 ± 0.92 | 7.57 ± 1.27 |
| 36–40 | 24 | 3.93 ± 1.26 | 3.45 ± 1.29 | 6.09 ± 1.94 |
| 41–45 | 25 | 1.92 ± 1.13 | 1.55 ± 1.05 | 2.92 ± 1.98 |
| 46–50 | 5 | 0.97 ± 0.68 | 0.82 ± 0.68 | 0.47 ± 1.05 |
| 51–64 | 16 | 0.30 ± 0.21 | −0.13 ± 0.31 | 0.48 ± 1.33 |

The full table also covers ages 3–30. For 65/75/85 there is effectively **zero true accommodation**. The subjectively "clear" range at near comes from depth of focus. Hofstetter's linear formulas reach 0 D at about 60 (min), 61.7 (mean) and 62.5 (max).

### Formulas
```text
# Hofstetter (D), clamp at >= 0
A_min = 15 - 0.25*age ; A_mean = 18.5 - 0.30*age ; A_max = 25 - 0.40*age

# Near point for an emmetrope (or a distance-corrected eye): d_near = 1 / A_eff  (m)
# A_eff = true amplitude + depth-of-focus allowance. Assumption, not from a fetched source:
#   about 0.5 D for presbyopes. Anderson's subjective 51–64 y = 0.48 ± 1.33 D supports this order.
# Defocus at viewing distance d (m), no near correction:
ΔD = max(0, 1/d - A_eff)
# With a reading add P_add (spectacles focused at 1/P_add m):
net = 1/d - P_add ;  ΔD = max(0, net - A_eff) if net > 0 else |net|   # can't relax accommodation below 0

# Blur-disk diameter (Strasburger et al. 2018, Eq. 1 and Eq. 8; small-angle, geometric optics)
b_rad = p * ΔD            # p = entrance-pupil diameter in metres
b_deg = 0.057 * p_mm * ΔD  # "b° = 0.057 p_mm D"
b_arcmin ≈ 3.44 * p_mm * ΔD
# Point-spread function for defocus ≈ uniform disk (cylinder), NOT a Gaussian (paper's main point).

# Acuity vs defocus (Blendowske 2015, via Strasburger Eq. 10; natural pupils 2–5 mm)
V/V_bc = 1 / (1 + D²)        # D = spherical error in diopters; decimal acuity ratio
```

### Worked reference values (DERIVED)
Pupil from W&Y (100 cd/m², 30° field, binocular), A_eff = 0.5 D:

| Age | Distance | Demand | Defocus (no near Rx) | Pupil | Blur disk | With +2.50 D readers (UNVERIFIED typical add) |
|---|---|---|---|---|---|---|
| 65 | 35 cm (phone) | 2.86 D | 2.36 D | 3.00 mm | 24 arcmin | 0 D, sharp |
| 65 | 60 cm (desktop) | 1.67 D | 1.17 D | 3.00 mm | 12 arcmin | 0.83 D myopic, 8.6 arcmin |
| 75 | 35 cm | 2.86 D | 2.36 D | 2.89 mm | 23 arcmin | 0 D |
| 75 | 60 cm | 1.67 D | 1.17 D | 2.89 mm | 12 arcmin | 0.83 D, 8.3 arcmin |
| 85 | 35 cm | 2.86 D | 2.36 D | 2.77 mm | 22 arcmin | 0 D |
| 85 | 60 cm | 1.67 D | 1.17 D | 2.77 mm | 11 arcmin | 0.83 D, 7.9 arcmin |

For scale: a 16 px x-height at 35 cm on a 460 ppi phone is about 9 arcmin, so a 23 arcmin blur disk exceeds the letter. The usual scenario is that people hold the phone farther away or use readers. Offer three profiles: "no readers", "readers (+2.50 D at 40 cm)" and "progressives/correct".

**Implementation:** convolve the image (in linear light) with a uniform disk of the computed angular diameter, converted to pixels via viewing distance and ppi. Note Strasburger: below about 0.25 D other aberrations dominate. Combine with the CSF/acuity loss (§4, §7) rather than double-counting: the published older-adult CSFs and acuities are measured *with* optimal refraction.

**Status:** Hofstetter: VERIFIED (secondary/tertiary). Anderson table: VERIFIED (primary). Blur formula and Blendowske: VERIFIED (primary). The 0.5 D depth-of-focus allowance and the +2.50 D add are UNVERIFIED assumptions; make them configurable.

---

## 4. Contrast sensitivity function (CSF) vs age

### Sources
1. **Owsley C, Sekuler R, Siemsen D (1983). "Contrast sensitivity throughout adulthood." *Vision Res* 23(7):689–699.** The primary was not fetched. The per-decade numbers were transcribed in **Shao S, Li Y, Meso AI, Holliman NS (2024). "Does empirical evidence from healthy aging studies predict a practical difference between visualizations for different age groups?" EG UK CGVC 2024, arXiv:2407.21767v2, Table 2** (fetched: https://arxiv.org/pdf/2407.21767). Conditions per Shao: static vertical sinusoidal gratings at 0.5–16 cpd, 3 m, mean luminance 103 cd/m², surround 2 cd/m², Optronix Model 200. **VERIFIED (secondary).** Caveat: the transcription is not monotonic in age (50s > 40s at 1–4 cpd), which probably reflects cohort or sampling in the original.
2. **Yan F-F, Hou F, Lu Z-L, Hu X, Huang C-B (2017). "Efficient characterization and classification of contrast sensitivity functions in aging." *Sci Rep* 7:5045. DOI 10.1038/s41598-017-05294-0, PMC5505956.** **VERIFIED (primary).** Young 22.6 ± 2.7 y (n=10) vs old 68.4 ± 4.9 y (n=17), qCSF. "The difference in contrast sensitivity between the aged and young groups increased from 0.13 ± 0.02 [50 trials] … 0.21 ± 0.01 for 300 trials at 0.5 c/d to 0.43 ± 0.02, 0.41 ± 0.02, and 0.37 ± 0.02 at 16 c/d" (log10 units). Truncated log-parabola model, as below.
3. **Mantiuk RK, Ramponi G. "Age-dependent predictor of visibility in complex scenes."** Author PDF (2017): https://www.cl.cam.ac.uk/~rkm38/pdfs/mantiuk2017age_vdp.pdf. The journal venue (believed to be J. Soc. Inf. Display, 2018) is UNVERIFIED. **VERIFIED (primary text).** They combined the CIE glare GSF, Pokorny lens and W&Y pupil, showed these optical factors cannot explain the Sloane et al. (1988) data (24 y vs 73 y), and added an empirical neural loss (Eq. 6).
4. **Sloane ME, Owsley C, Alvarez SL (1988) *Vision Res* 28(11):1235** (PMID 3253994, abstract fetched): the older adults' loss "increased with increasing spatial frequency, but also became more pronounced with decreases in luminance"; senile miosis was not responsible.
5. **Mäntyjärvi M, Laitinen T (2001) *J Cataract Refract Surg* 27:261** (PMID 11226793, abstract fetched): Pelli-Robson monocular mean 1.84 (20–39 y) vs 1.68 (≥60 y) log CS.
6. Alternative parametric model (not recommended as primary): **Joulan K, Brémond R, Hautière N (2015)**, age-dependent Barten CSF, PMC4453283. Fitted σ0(A) and η(A) appear in Eqs. 18–19, but the MathML extraction was garbled, so the exact grouping of terms is **UNVERIFIED**.

### Formulas
```text
# Truncated log-parabola CSF (as used by qCSF; Yan et al. 2017)
log10 S(f) = log10(γmax) + log10(0.5) * [ (log10 f - log10 fmax) / (0.5 β) ]²     (β = FWHM in log10 units)
log10 S(f) = log10(γmax) - δ      for  log10 f < log10 fmax - 0.5 β sqrt(-δ / log10 0.5)     (low-f truncation)

# Mantiuk & Ramponi empirical neural sensitivity loss (added to the neural CSF/noise of HDR-VDP-2)
log10(ΔS) = -(β * log2(ρ + α)) * max(a - 24, 0),   α = 0.75, β = 0.00195,   ρ in cpd, a = age
```

### Validation reference data
**Owsley 1983 CS (linear) as transcribed by Shao et al. 2024, Table 2:**

| Age | 0.5 cpd | 1 | 2 | 4 | 8 | 16 |
|---|---|---|---|---|---|---|
| 20s | 27.10 | 83.56 | 187.50 | 250.61 | 110.92 | 29.31 |
| 30s | 20.99 | 76.03 | 155.96 | 161.07 | 84.33 | 19.63 |
| 40s | 22.59 | 69.66 | 176.60 | 163.31 | 99.77 | 18.58 |
| 50s | 25.18 | 103.75 | 233.88 | 233.88 | 89.54 | 13.74 |
| 60s | 24.49 | 81.66 | 145.88 | 112.20 | 50.93 | 11.14 |
| 70s | 26.30 | 87.10 | 110.15 | 77.45 | 29.38 | 7.48 |
| 80s | 27.10 | 88.31 | 115.35 | 55.85 | 22.91 | 5.12 |

Log-parabola fits to the table above, fitted to 1–16 cpd (DERIVED; grid least-squares in log10 CS):

| Group | γmax (peak CS) | fmax (cpd) | FWHM β (octaves) | RMSE (log10) |
|---|---|---|---|---|
| 20s | 234 | 3.15 | 2.70 | 0.028 |
| 60s | 143 | 2.40 | 2.85 | 0.014 |
| 70s | 108 | 1.80 | 3.20 | 0.013 |
| 80s | 103 | 1.52 | 3.25 | 0.038 |

Implementation: band 65 → interpolate between 60s and 70s; band 75 → 70s; band 85 → 80s.

Mantiuk neural-loss term, log10 sensitivity change (DERIVED from Eq. 6):

| Age | 0.5 | 1 | 2 | 4 | 8 | 16 cpd |
|---|---|---|---|---|---|---|
| 65 | −0.026 | −0.065 | −0.117 | −0.180 | −0.250 | −0.325 |
| 75 | −0.032 | −0.080 | −0.145 | −0.224 | −0.311 | −0.404 |
| 85 | −0.038 | −0.096 | −0.174 | −0.267 | −0.372 | −0.484 |

Consistency check: Yan et al. observed old − young ≈ −0.13 to −0.21 log at 0.5 cpd and −0.37 to −0.43 at 16 cpd at age about 68. Owsley's 70s vs 20s gives −0.01 (0.5), −0.23 (2), −0.58 (8) and −0.59 (16) log. Mantiuk's neural term alone at 68 y gives −0.03 (0.5) to −0.33 (16). The optical terms (glare, lens, pupil) add little at photopic levels. Expect about 0.3–0.6 log loss at ≥8 cpd for 70–80 y, and up to 0.2 log at low SF.

### How to implement
- Apply as a spatial-frequency-dependent **contrast attenuation** in a Laplacian/steerable pyramid: per band, attenuate contrast by S_old(f)/S_young(f), or better, threshold contrasts below 1/S_old(f) (visibility masking). Use cpd computed from viewing distance and ppi.
- For a design-findings tool the key output is a visibility map: is a feature's contrast at its dominant SF above 1/S_age(f)?
- Shao et al.'s practical recommendation (VERIFIED, from the abstract): "Universally usable visualization should use a contrast of 0.02 or higher and be designed to avoid spatial frequencies greater than eight cycles per degree to accommodate all ages."

**Status:** Owsley numbers VERIFIED (secondary transcription). Yan differences VERIFIED (primary). Mantiuk model VERIFIED (primary text). Fits DERIVED. Joulan constants UNVERIFIED.

---

## 5. Intraocular straylight / disability glare vs age

### Sources
- **CIE 146:2002 / CIE General Disability Glare Equation (Vos & van den Berg).** VERIFIED from two independent fetched secondary sources:
  1. Łabuz G. (2017) PhD thesis *Ocular Straylight and Artificial Lenses*, Erasmus Univ. Rotterdam, Chapter 2 "Introduction to straylight": https://repub.eur.nl/pub/102424/102424_Chapter_2-Introduction_to_straylight.pdf
  2. Bará S, Bao-Varela C (2023) "Skyglow inside your eyes", *Int J Sustainable Lighting* (arXiv:2212.09103), Eq. 2: https://arxiv.org/pdf/2212.09103
- **CIE 135/1-6 (1999) full Glare Spread Function, Vos & van den Berg.** Constants read from HDR-VDP 3.0.6 `utils/hdrvdp_otf_cie99.m` (Mantiuk), a mirror at https://raw.githubusercontent.com/lvsn/beyondthepixel/main/Learning%20Tasks/HDR/hdrvdp-3.0.6/utils/hdrvdp_otf_cie99.m. That file contains the analytical Fourier transform. I reconstructed the spatial form below from its term structure. Cross-check: the reconstruction agrees with the general equation within about 0.1 log at 3–20° (see table). **VERIFIED (secondary, constants) / form DERIVED.**
- **Age norm of the straylight parameter.** C-Quant/GLARE-project European norm "Log(s) = log(7 × (1 + (age/65)⁴))", quoted in Longhi Bitencourt E et al. (2019) "South American Values of the Optical Straylight Function", *Vision* 4(1):2, DOI 10.3390/vision4010002, PMC7157603. **VERIFIED (secondary).** The same paper fits Brazilian data with log(8.92·(1+(age/70.34)⁴)). The Łabuz thesis says a young eye has log(s) ≈ 0.9, "remains at this level until age 40, then it gradually increases to be doubled at the age of 65 years". For cataract the thesis says: "a mean straylight increase of 1.05 log(s), 1.36 log(s) and 1.54 log(s) was found in patients with cortical, nuclear and posterior subcapsular cataract". Given the young-eye level of about 0.9 and "95-year-old lenses (log[s]=1.52)", these read as absolute group means, not increments. The wording is ambiguous, so check against the primary (de Waard et al.) before relying on it. The van den Berg et al. 2007 AJO primary ("doubles by 65, triples by 77"; SD about 0.10 log) appeared only in search snippets and is **UNVERIFIED**.
- Pseudophakic norm (Łabuz, Reus, van den Berg 2015, *JCRS* 41:1406, PMID 26287879, abstract fetched): log(s) = 0.0044 × age + 0.89 (±0.42, 95% CI).

### Formulas
```text
# straylight parameter s(θ) = θ² · PSF(θ)  [deg²/sr];  clinical log(s) is usually measured at ~7°
# CIE General Disability Glare Equation, valid 0.1° < θ < 100°, PSF in sr⁻¹, θ in degrees
PSF(θ, A, p) = 10/θ³ + (5/θ² + 0.1·p/θ) · [1 + (A/62.5)⁴] + 0.0025·p
# Age-adjusted Stiles–Holladay (1°–30°), per TNO/Vos abstract in search results: L_eq/E = 10·[1 + (A/70)⁴]/θ²   (UNVERIFIED wording)
# p = pigmentation: 0 dark (non-Caucasian), 0.5 brown, 1.0 blue-green (Bará); HDR-VDP: 1.2 light blue

# CIE 135/1 (1999) full GSF (reconstructed from HDR-VDP constants), a4 = (A/70)^4:
GSF(θ) = { (1 - 0.08 a4) · [ 9.2e6/(1+(θ/0.0046)²)^1.5 + 1.5e5/(1+(θ/0.045)²)^1.5 ]
         + (1 + 1.6 a4) · [ 400/(1+(θ/0.1)²) + 3e-8 θ² ]
         + p (1 + 1.6 a4) · [ 1300/(1+(θ/0.1)²)^1.5 + 0.8/(1+(θ/0.1)²)^0.5 ]
         + 2.5e-3 p } / [ 1 + p (0.0417 + 0.055 a4) ]

# Veiling luminance from a glare source of corneal illuminance E_gl (lux): L_veil = E_gl · PSF(θ)  (cd/m²)
# Clinical age norm (C-Quant): log10 s = log10(7 · (1 + (A/65)^4))
```

### Reference values (DERIVED)
log10(s) at p = 0.5:

| Age | Model | 1° | 3° | 7° | 10° | 20° |
|---|---|---|---|---|---|---|
| 25 | General eq. | 1.18 | 0.94 | 0.84 | 0.83 | 0.86 |
| 25 | CIE99 GSF | 1.28 | 0.96 | 0.81 | 0.78 | 0.78 |
| 65 | General eq. | 1.32 | 1.16 | 1.12 | 1.12 | 1.15 |
| 65 | CIE99 GSF | 1.36 | 1.13 | 1.05 | 1.03 | 1.05 |
| 75 | General eq. | 1.41 | 1.28 | 1.25 | 1.26 | 1.29 |
| 75 | CIE99 GSF | 1.41 | 1.23 | 1.17 | 1.16 | 1.19 |
| 85 | General eq. | 1.51 | 1.42 | 1.40 | 1.41 | 1.44 |
| 85 | CIE99 GSF | 1.48 | 1.34 | 1.30 | 1.30 | 1.32 |

C-Quant age-norm log(s): 20 y 0.849, 25 y 0.854, 45 y 0.935, 65 y 1.146, 75 y 1.288, 80 y 1.363, 85 y 1.439.

### How to implement
For screens, the effect matters for bright UI elements (white panels, light text on dark, bright images) near low-luminance content, and for sun or lamps in the field of view. Convolve the luminance image with the age GSF. HDR-VDP's approach: Fourier-domain filtering, image padded with mean luminance, kernel sampled at 8 samples/arcmin near 0°. Add the result as a veil. Mantiuk found the effect on grating CSF at uniform luminance small (≤0.04 log). Use it mainly for **high-contrast and dark-mode** findings.

**Status:** General equation VERIFIED (secondary ×2). CIE99 constants VERIFIED (secondary code). C-Quant norm VERIFIED (secondary). van den Berg 2007 primary UNVERIFIED.

---

## 6. Colour discrimination vs age (tritan worst)

### Sources
- **Shinomori K, Panorgias A, Werner JS (2016). "Discrimination thresholds of normal and anomalous trichromats: Model of senescent changes in ocular media density on the Cambridge Colour Test." *JOSA A* 33(3):A65–A76. DOI 10.1364/JOSAA.33.000A65, PMC5316232.** 162 colour-normal observers aged 16–88. **VERIFIED (primary)**, Tables 1–2 read.
- Knoblauch K, Vital-Durand F, Barbur JL (2001) *Vision Res* 41:23–36 (DOI 10.1016/S0042-6989(00)00205-4). Only search summaries were read: sensitivity "varied similarly along all three axes". **UNVERIFIED** numbers.
- Paramei GV (2012) *JOSA A* 29(2):A290 and Paramei & Oakley (2014) *JOSA A* 31(4):A375. Not fetched. Per Shinomori, Paramei's 50–59 y upper tolerance limits were 82 / 127 / 159 (P/D/T) with 8 s presentation. **VERIFIED (secondary quote).**

### Data (Shinomori et al. 2016)
CCT vector length in u′v′ × 10⁻⁴. Table 1: linear fit for protan/deutan, bilinear for tritan with a breakpoint at 67.7 y.

| Vector | Slope 1 (/yr) | Slope 2 (/yr, >67.7 y) | VL at 20 y | VL at 67.7 y | VL at 80 y | r² |
|---|---|---|---|---|---|---|
| Protan (mean) | 0.409 | – | 47.0 | (66.5) | 71.6 | 0.144 |
| Deutan (mean) | 0.468 | – | 45.6 | (67.9) | 73.7 | 0.185 |
| Tritan (mean) | 0.992 | 10.02 | 72.4 | 119.7 | 243.0 | 0.449 |
| Tritan (mean + 1 SD) | 1.723 | 13.45 | 100.7 | 182.8 | 348.5 | – |

Table 2, tolerance limits (90% of population, 95% probability):

| | 16–30 y | 31–60 y | 61–88 y |
|---|---|---|---|
| Protan | 78.3 | 95.8 | 124.9 |
| Deutan | 79.3 | 88.8 | 131.7 |
| Tritan | 138.1 | 190.5 | 356.4 |

### Model to implement
```text
VL_P(A) = 47.0 + 0.409 (A - 20)
VL_D(A) = 45.6 + 0.468 (A - 20)
VL_T(A) = 72.4 + 0.992 (A - 20)            for A <= 67.7
        = 119.7 + 10.02 (A - 67.7)         for A >  67.7       (fit data to 88 y)
threshold_multiplier_X(A) = VL_X(A) / VL_X(25)
```

DERIVED multipliers vs 25 y:

| Age | Protan | Deutan | Tritan |
|---|---|---|---|
| 65 | 1.33 | 1.39 | 1.51 |
| 75 | 1.42 | 1.49 | 2.49 |
| 85 | 1.50 | 1.59 | 3.79 (VL 293; beyond the 80 y table value, data extend to 88 y) |

**Implementation:** in a cone-opponent space (e.g. DKL or LMS-based L−M and S−(L+M) axes, after the §1 lens transform), divide chromatic contrast along the red–green axis by about the protan/deutan multiplier and along the S (blue–yellow) axis by the tritan multiplier. Equivalently, flag colour pairs whose ΔE along those axes falls below threshold × multiplier. Shinomori show that much of the deutan/tritan loss tracks the age change in ocular-media density, so if §1 is applied spectrally, apply only the residual (neural) part. The paper notes the "ratios of the thresholds at the retina … are about one" for deutan/tritan. A simpler and safer choice is to apply the empirical multipliers *without* the §1 chromatic effect, to avoid double-counting.

**Status:** VERIFIED (primary). Multipliers DERIVED.

---

## 7. Visual acuity vs age (healthy eyes)

### Sources
- **Elliott DB, Yang KC, Whitaker D (1995). "Visual acuity changes throughout adulthood in normal, healthy eyes: seeing beyond 6/6." *Optom Vis Sci* 72(3):186–191. DOI 10.1097/00006324-199503000-00006, PMID 7609941.** Abstract fetched via E-utilities. **VERIFIED (primary abstract).** n=223, 18–80 y: "Mean logMAR VA improved from −0.13 (Snellen 6/4.5) in 18- to 24-year-olds to −0.16 (6/4(−1)) in 25- to 29-year-olds and then gradually became worse with age to a mean value of −0.02 (6/6+1) for subjects over 75 years." Intermediate decade means are in the paper's table and are UNVERIFIED.
- **Keuken A, Subramanian A, Mueller-Schotte S, Barbur JL (2022). "Age-related normal limits for spatial vision." *Ophthalmic Physiol Opt* 42(6):1363–1378. DOI 10.1111/opo.13037** (City OA PDF fetched). Model: dependent variable = b1 + b2·{exp[(Age − b3)^b4] − 1}. The equation was ambiguous in the PDF text; the parameters appear only in figure insets and are **UNVERIFIED**. Findings: photopic VA/CT stable to about 50 y, then mean and spread both rise; mesopic changes begin about 30 y. Sample ETDRS binocular VA −0.15 ± 0.08 logMAR (mean age 43.4).
- **ISO 24509:2019 Annex A, Table A.1**: decimal VA vs age and viewing distance at 100 cd/m², with far-point-corrected spectacles (i.e. *no reading glasses*; presbyopia included). **VERIFIED (primary, iTeh sample)**. See §9; this is the most directly usable table for "phone at 30 cm without readers".

### Implementation
- Corrected distance acuity (no disease): logMAR about −0.10 at 65, −0.05 at 75 and −0.02 at 75+ (interpolated from the Elliott endpoints; intermediate values DERIVED/approximate). Apply the equivalent extra blur or high-SF cutoff relative to young (−0.13 to −0.16).
- Uncorrected near (presbyopic): use ISO 24509 Table A.1 or the §3 defocus model. Both give logMAR of about 0.4–0.75 at 30–50 cm for 65–85 y (e.g. ISO: 70 y at 0.3 m gives V = 0.176, i.e. logMAR 0.75).

**Status:** as noted per item.

---

## 8. Reading: critical print size (CPS) and reading speed vs age

### Source
**Calabrèse A, Cheong AMY, Cheung S-H, He Y, Kwon M, Mansfield JS, et al. (2016). "Baseline MNREAD Measures for Normally Sighted Subjects From Childhood to Old Age." *IOVS* 57(8):3836. DOI 10.1167/iovs.16-19580, PMC4961000.** n=645, 8–81 y, best-corrected (older subjects wore their own reading correction, nominal 40 cm). **VERIFIED (primary)**.

### Values (piecewise-linear "trilinear" models)
```text
CPS (logMAR):  0.08 constant 8–23 y; rises slowly to 0.21 at 68 y; then faster to 0.34 at 81 y
   => CPS(A) ≈ 0.08                                   A <= 23
               0.08 + (0.21-0.08)*(A-23)/45   (≈0.00289/yr)   23 < A <= 68
               0.21 + (0.34-0.21)*(A-68)/13   (=0.0100/yr)    68 < A <= 81  (extrapolate with care to 85: ≈0.38)
MRS (max reading speed, wpm): 137 at 8 → 202 at 16 → ~200 at 40 → 175 at 81  (linear 40–81: −0.61 wpm/yr)
Reading acuity RA (logMAR): −0.10 at 8 → −0.18 at 16 → −0.05 at 81 (linear ≈ +0.002/yr after 16)
Reading accessibility index ACC: 1.0 ± 0.14 (16–40 y) → 0.88 at 81
Reverse polarity (light-on-dark): CPS +0.027 logMAR (95% CI 0.002–0.052), RA +0.017 logMAR
```
DERIVED CPS: 65 y ≈ 0.20, 75 y ≈ 0.28, 85 y ≈ 0.38 logMAR (85 is extrapolated).

**Converting CPS to a minimum comfortable text size:** logMAR 0 ⇔ x-height subtends 5 arcmin (MNREAD convention; standard, not re-verified here). The x-height angle = 5·10^CPS arcmin. At 75 y that is 5·10^0.28 ≈ 9.5 arcmin. At 35 cm that equals 0.97 mm x-height, roughly 1.9 mm em, about 5.5 pt (assuming x-height ≈ 0.5 em, which is font-dependent). These are thresholds for *maximum reading speed* with correction; add margin. Note the MNREAD subjects wore near correction.

**Status:** VERIFIED (primary). Conversion DERIVED.

---

## 9. JIS S 0032 / ISO 24509: minimum legible font size; JIS S 0033 / ISO 24505 / ISO 24502: colour and contrast

### Sources
- **ISO 24509:2019 "Ergonomics — Accessible design — A method for estimating minimum legible font size for people at any age."** The official iTeh preview sample (pp. 1–7, which include the full method, Table 1, Table 2, Annex A and Annex B) was fetched: https://cdn.standards.iteh.ai/samples/69766/d14fe0798a1b48f9ba4a13509d1d5d12/ISO-24509-2019.pdf. **VERIFIED (primary).** Annex A/B "Data are taken from JIS S 0032". Validity: 6–90 y, 0.2–100 m, 0.01–3000 cd/m², contrast 0–100% (Michelson). Minimum legible size = 80% legibility (a threshold, not a comfortable size).
- **Sagawa K, Kurakata K (2013). "Estimation of legible font size for elderly people — Accessible design of characters in signs and displays and its standardization." *Synthesiology* 6(1)** (English edition pp. 38–49; Japanese pp. 24–33/34–44). Fetched: https://www.aist.go.jp/pdf/aist_e/synthesiology_e/vol6_no1/vol06_01_p38_p49.pdf and the Japanese PDF. **VERIFIED (primary)** JIS S 0032 Japanese-character coefficients. Visual-acuity data: 111 subjects (teens–70s), corrected for the far point (5 m) with "遠点補正眼鏡", i.e. no reading glasses.
- **ISO 24505:2016** colour combinations. iTeh sample fetched: https://cdn.standards.iteh.ai/samples/63752/3fbd800976ec499b9e1a568a495792a9/ISO-24505-2016.pdf. Superseded/being replaced by ISO 24505-1:2025 (per ISO search listing; status UNVERIFIED).
- **ISO 24502:2010** "Specification of age-related luminance contrast for coloured light" and **JIS S 0033**: the formulas could **not** be fetched (paywalled; no sample found). Scope (from ISO catalogue summaries): photopic only, ages 10–79, uses age-dependent spectral luminous efficiency. The underlying data are Sagawa K, Takahashi Y (2001) "Spectral luminous efficiency as a function of age", *JOSA A* 18(11):2659–2667. Per the abstract snippet: 91 observers by flicker photometry, 97 by brightness matching, ages 11–78, a log-linear change with age at each wavelength. **The coefficients are UNVERIFIED.**

### ISO 24509 / JIS S 0032 method (VERIFIED)
```text
V   = k · V0            # V0 = visual acuity (decimal) at 100 cd/m² from Table A.1 (age, distance); k from Table B.1 (luminance)
S   = D / V             # size factor; D = viewing distance (m)
Pmin = a·S + b          # minimum legible font size (points; ISO defines 1 pt = 0.3514 mm)
Pmin,c = r · Pmin       # contrast correction, Table 2

# ISO 24509 Table 1 (Latin characters):  Serif a=8.2 b=2.6 ; Sans-serif a=6.4 b=3.0
# JIS S 0032 (Sagawa & Kurakata 2013, Table 1, Japanese):
#   明朝 (serif):    kana/numerals a=8.2 b=2.6 ; kanji 5–10 strokes a=9.6 b=2.8 ; kanji 11–15 strokes a=9.6 b=3.6
#   ゴシック (sans): kana/numerals a=6.4 b=3.0 ; kanji 5–10 strokes a=8.1 b=3.4 ; kanji 11–15 strokes a=8.6 b=4.1
# Worked example in paper: 70 y, 0.5 m, 100 cd/m², V≈0.4 → S=1.25 → Gothic kanji 5–10: 8.1×1.25+3.4 = 13.5 pt; Mincho 14.8 pt
```

ISO 24509 Table 2, contrast correction r (Michelson contrast %, positive = dark text on light / negative = light on dark):

| C% | 100 | 90 | 80 | 70 | 60 | 50 | 40 | 30 | 20 | 10 | 5 | 2.5 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| pos | 1.00 | 1.04 | 1.09 | 1.15 | 1.23 | 1.33 | 1.46 | 1.66 | 2.01 | 2.89 | 4.45 | 7.75 |
| neg | 1.00 | 1.05 | 1.11 | 1.18 | 1.28 | 1.40 | 1.57 | 1.84 | 2.32 | 3.68 | 6.62 | 17.99 |

ISO 24509 Table A.1 excerpt (decimal VA at 100 cd/m², far-corrected). Full table: ages 6–90 every 2 y × 12 distances.

| Age | 0.2 m | 0.3 m | 0.5 m | 1 m | 2 m | 5 m |
|---|---|---|---|---|---|---|
| 20 | 0.767 | 0.998 | 1.231 | 1.441 | 1.559 | 1.634 |
| 30 | 0.476 | 0.706 | 0.967 | 1.224 | 1.378 | 1.479 |
| 40 | 0.295 | 0.499 | 0.759 | 1.040 | 1.218 | 1.339 |
| 50 | 0.183 | 0.353 | 0.596 | 0.884 | 1.076 | 1.211 |
| 60 | 0.114 | 0.249 | 0.468 | 0.751 | 0.951 | 1.096 |
| 64 | 0.094 | 0.217 | 0.425 | 0.704 | 0.906 | 1.053 |
| 66 | 0.085 | 0.203 | 0.405 | 0.681 | 0.884 | 1.033 |
| 70 | 0.070 | 0.176 | 0.368 | 0.638 | 0.841 | 0.992 |
| 74 | 0.058 | 0.154 | 0.334 | 0.598 | 0.800 | 0.953 |
| 76 | 0.053 | 0.143 | 0.318 | 0.579 | 0.781 | 0.935 |
| 80 | 0.044 | 0.125 | 0.289 | 0.543 | 0.743 | 0.898 |
| 84 | 0.036 | 0.109 | 0.262 | 0.508 | 0.708 | 0.863 |
| 86 | 0.033 | 0.101 | 0.250 | 0.492 | 0.690 | 0.846 |
| 90 | 0.027 | 0.088 | 0.227 | 0.461 | 0.657 | 0.813 |

(Other columns in the standard: 3, 10, 20, 30, 50 and 100 m.) The 65/75/85 bands are not tabulated; interpolate between 64/66, 74/76 and 84/86.

ISO 24509 Table B.1, luminance correction k (selected values; the full table runs 0.01–3000 cd/m²):

| cd/m² | 0.1 | 0.5 | 1 | 2 | 5 | 10 | 20 | 50 | 100 | 200 | 500 | 1000 | 3000 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| k | 0.271 | 0.441 | 0.514 | 0.587 | 0.684 | 0.757 | 0.830 | 0.927 | 1.000 | 1.036 | 1.083 | 1.119 | 1.176 |

Worked example (DERIVED; sans-serif Latin, 75 y, phone at 0.35 m, 200 cd/m², 100% contrast): V0 at 0.3 m ≈ 0.149 and at 0.5 m ≈ 0.326 (interp. 74/76), so V0(0.35 m) ≈ 0.19 (linear interp.). k = 1.036 gives V ≈ 0.200, S ≈ 1.75 and Pmin ≈ 6.4·1.75 + 3.0 ≈ 14.2 pt. That is about 5.0 mm character size (ISO point = 0.3514 mm), which is why "no readers" is a critical scenario.

### ISO 24505:2016 (VERIFIED from sample, partial)
This is not an equation model. It uses 13 "fundamental colours" (Munsell hues R, YR, Y, GY, G, BG, B, PB, P, RP, plus white, grey and black). Each has Span 1 (50% similarity) and Span 2 (10%). Pair conspicuity is rated +, ++ or +++ in four tables: young/old × photopic (>10 lx; data at 500 lx) and mesopic (<10 lx; data at 0.5 lx). "Tables 1 and 3 for younger people are applicable to people under age 50 and Tables 2 and 4 … for older people over 50." Applies to object colours. Self-luminous displays need a Munsell conversion (Annex C), and stimuli must exceed 20 arcmin. Only part of Table 1 (young, photopic) was visible in the sample. Tables 2 and 4 (older) are **UNVERIFIED**.

### ISO 24502 / JIS S 0033 (UNVERIFIED)
Planned stand-in until the standard is obtained: compute "age-related luminance" as Y_age = ∫ SPD(λ)·V(λ)·T_rel(λ, A) dλ, with T_rel from §1, then Michelson or Weber contrast. **This is my approximation, not the standard's formula.**

---

## 10. Common eye conditions (opt-in simulations, explicitly non-diagnostic)

### Sources (VERIFIED, fetched official pages and abstracts)
- **NEI, Cataracts**: https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/cataracts. Symptoms: "vision is cloudy or blurry", "Colors look faded", "can't see well at night", "Lamps, sunlight, or headlights seem too bright", "halo around lights", double vision. "By age 80, most people either have cataracts or have had cataract surgery."
- **NEI, AMD**: https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/age-related-macular-degeneration. "Loss of the central vision you need to see details straight ahead"; "Straight lines looking wavy"; blurry area "may get bigger or you may see blank spots"; "Early dry AMD doesn't cause any symptoms"; "People age 55 and older are more likely to have AMD."
- **NEI, Glaucoma**: https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/glaucoma. Gradual loss "usually starting with your side (peripheral) vision"; higher risk over 60.
- **NEI, Diabetic retinopathy**: https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/diabetic-retinopathy. Early stages usually symptomless; later "dark, floating spots or streaks that look like cobwebs", blurry vision; changes "may come and go".
- **Crabb DP, Smith ND, Glen FC, Burton R, Garway-Heath DF (2013). "How does glaucoma look?: patient perception of visual field loss." *Ophthalmology* 120(6):1120–6. DOI 10.1016/j.ophtha.2012.11.043** (abstract fetched). None of 50 patients chose black-tunnel or black-patch images. 54% chose "blurred patches", 16% "missing patches", and 26% were unaware of their loss. **Do not render glaucoma as a black tunnel.**
- **Jones PR, Somoskeöy T, Chow-Wing-Bom H, Crabb DP (2020). "Seeing other perspectives: evaluating the use of virtual and augmented reality to simulate visual impairments (OpenVisSim)." *npj Digit Med* 3:32. DOI 10.1038/s41746-020-0242-6, PMC7064490.** Gaze-contingent blur driven by perimetry data, which elicited glaucoma-like search and mobility deficits. They note contrast-sensitivity changes are hard to simulate on current hardware. Technical details are in Jones & Ometto (2018), not fetched.
- Cataract straylight levels (§5, Łabuz thesis): mean log(s) about 1.05 (cortical), 1.36 (nuclear), 1.54 (PSC). "straylight of best 95-year-old lenses (log[s]=1.52) is comparable to the average effect of cataract". So cataract can be simulated as the §5 GSF at an effective age of about 95 plus extra lens density.
- Krösl et al. (CatARact / XREye, IEEE VR / ISMAR 2019–2020): **not fetched, UNVERIFIED.** They are worth reading for calibrated cataract simulation in XR.

### Suggested simulation primitives
| Condition | Render as | Parameters to expose |
|---|---|---|
| Cataract | GSF veil at effective age ~90–100 (§5) + extra lens density (§1, nuclear = yellow/brown) + contrast loss + mild blur; halos around bright UI | severity 0–1 → log(s) 1.2–1.6 |
| AMD (dry/wet) | central (gaze-locked) region of blur/low contrast, growing into scotoma with soft "filled-in" edges, plus metamorphopsia (local warping) | scotoma radius (deg), distortion amplitude |
| Glaucoma | peripheral/arcuate field regions of **blur/fading** (not black), sparing the centre until late | field map (e.g. 24-2 grid), MD in dB |
| Diabetic retinopathy | scattered patchy blur/dark spots and floaters; fluctuating | spot density, size |

**Status:** NEI quotes and Crabb/Jones VERIFIED (primary). Parameter mappings are design suggestions (DERIVED/UNVERIFIED).

---

## 11. Screen luminance in ambient light: effective contrast

### Source
**Chen H-W, Lee J-H, Lin B-Y, Chen S, Wu S-T (2018). "Liquid crystal display and organic light-emitting diode display: present status and future perspectives." *Light Sci Appl* 7:17168. DOI 10.1038/lsa.2017.168, PMC6060049.** **VERIFIED (primary text).** The equation is an image, but the variables are defined in the text: "ACR = (T_on + A)/(T_off + A), where Ton (Toff) represents the on-state (off-state) brightness … and A is the intensity of reflected light". Typical reflectance: "for smartphones … only a simple grade AR coating is used, and the total surface reflectance amounts to ~4.4%". TVs with AR coating: "reflectance is 1.2%". Example parameters used: LCD phone 600 nits, CR 2000:1; OLED phone 500 nits, CR ∞; the LCD/OLED ACR crossover was at 107 lux.

### Formulas
```text
L_refl = R · E_amb / π              # diffuse (Lambertian) reflection, cd/m²; E_amb in lux, R = luminous reflectance
                                     # (standard photometry; not re-verified from a fetched source)
C_eff (ratio)   = (L_hi + L_refl) / (L_lo + L_refl)
C_eff (Weber)   = (L_hi - L_lo) / (L_lo + L_refl)
C_eff (Michelson)= (L_hi - L_lo) / (L_hi + L_lo + 2 L_refl)
# then apply age veil (§5) and age CSF/threshold (§4) on the reduced contrast
```
DERIVED example: phone at 500 cd/m² white / 0.5 cd/m² black, R = 4.4%, E = 30 000 lux (UNVERIFIED typical shaded-to-direct daylight value). L_refl = 0.044·30000/π ≈ 420 cd/m². The contrast ratio falls from 1000:1 to (500+420)/(0.5+420) ≈ 2.2:1, and mid-grey text contrasts collapse. Feed this into the ISO 24509 contrast correction (Table 2) and the CSF.

Specular reflections of the sun or lamps (Chen's "A1") are avoidable by tilting the device. Model only the diffuse "A2" component by default.

**Status:** ACR form and reflectance values VERIFIED (primary). Lambertian conversion and ambient lux levels UNVERIFIED (standard physics / typical values).

---

## Summary of gaps / to-do
1. Primary PDFs not fetched: Watson & Yellott 2012 (formula triple-checked via secondaries), van de Kraats 2007 (one implementation only), Pokorny 1987 Table I (one implementation plus an abstract cross-check), Owsley 1983 (secondary transcription), CIE 135/146 (secondary). Obtain them to upgrade the status.
2. ISO 24502 / JIS S 0033 age-related luminance-contrast formula and Sagawa & Takahashi 2001 coefficients: **missing**.
3. ISO 24505 older-adult conspicuity tables (Tables 2 and 4): **missing** (sample truncated).
4. Elliott 1995 per-decade VA means, Keuken 2022 b1–b4 parameters, Winn 1994 slopes and van den Berg 2007 SD: **missing** (figure or table images only).
5. Typical reading-add power, depth-of-focus allowance and ambient lux are assumptions; keep them configurable.
