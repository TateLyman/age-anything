# Study protocol: does age-anything predict what older adults actually struggle with?

**Status: DRAFT v0.1, not yet reviewed by an ethics committee. Do not recruit anyone until §9 is done.**

## 1. Question

When older adults use web pages, how well do these four predict the problems they actually run into, and whether they succeed?

| Predictor | What it is |
|---|---|
| **P1 age-anything** | instant-mode findings at the participant's own age, device and glasses |
| **P2 LLM persona** | a general-purpose LLM given the page and the fixed prompt in `tasks/llm-persona-prompt.md` ("you are 80…") |
| **P3 axe-core** | automated WCAG checker, default rules |
| **P4 Lighthouse** | accessibility category audits |

The predictors are compared against observed problems and task outcomes. No predictor's output is shown to participants or to the coder before coding is done (§6).

## 2. Hypotheses (pre-registered before any data is seen)

- **H1.** For problems observed in at least one participant, P1 has higher recall than P3 and P4.
- **H2.** P1 has higher precision than P2.
- **H3.** The age-anything score of a page and task predicts task success. The effect is a positive logistic regression slope, and the 95 % CI of the AUC excludes 0.5.

Exploratory: whether the legibility cut-points (0.75 / 0.45) and the touch model's predicted miss rates match observed difficulty and observed mis-taps.

We will report every hypothesis, whatever the result. A null or negative result is still a result.

## 3. Participants

- **Pilot (M4):** 8–12 adults aged 65+. A pilot this size estimates feasibility and effect sizes. It is **not** powered to confirm H1–H3, and the paper will say so.
- **Inclusion:**
  - aged 65 or over;
  - uses a smartphone or computer at least weekly;
  - able to give informed consent;
  - reads English or Japanese.
- **Exclusion:** none by eye condition, but we record self-reported conditions (cataract, glaucoma, AMD, diabetic eye disease, other) and analyse with and without them. age-anything models a typical healthy eye.
- **Recruitment:** community centres, libraries, senior programmes, family networks.
  - **Not** people the researcher cares for in a clinical role: that relationship can make it hard to say no.
  - Participation is voluntary, and stopping at any time has no consequence.
- **Thanks:** a small gift card or a printed large-print guide to phone settings, decided before recruitment and the same for everyone.

## 4. Materials

- **Pages.** All tasks are read-only, with no logins and no real transactions.
  - 4 AgeBench pairs (broken and fixed), served locally. Each participant sees only one version of each pair, counterbalanced.
  - 4 real public pages chosen from the Index seed list.
- **Devices.** The participant's own phone where possible, otherwise a study phone. We record:
  - model and screen size;
  - text-size setting;
  - viewing distance (measured once, with a tape measure, at a natural reading posture);
  - glasses worn during the session.
- **Tasks:** `tasks/tasks.en.md` and `tasks/tasks.ja.md`. 8 tasks, about 3 minutes each, 5 minutes maximum.
- **Data capture:** `capture/index.html`, an offline page the observer uses on a laptop. Data stays on that laptop.

## 5. Procedure (about 45 minutes)

1. Welcome, information sheet, consent (`consent.en.md` / `consent.ja.md`). The participant keeps a copy.
2. Background questions: age band (65–69, 70–74, 75–79, 80–84, 85+), device habits, glasses, self-reported eye conditions. **No names in the data**, only a code such as P07.
3. Distance measurement and device settings.
4. A practice task on a neutral page.
5. 8 tasks in counterbalanced order. For each task:
   - The participant thinks aloud.
   - The observer records success (yes / partial / no), time, observed mis-taps (touched something other than intended), problems with the element involved, and help needed.
   - Then the Single Ease Question (1–7).
6. A short interview: "What was hardest today?"
7. Debrief, thanks.

Breaks are offered at any time. If a participant seems tired or distressed, we stop and thank them; all data collected so far is kept only if they agree.

## 6. Coding observed problems (blind)

1. A coder turns observer notes into **observed problems**: a (page, element, problem type) record, using the codebook `analysis/codebook.md`.
2. The coder does this **before** seeing any predictor output.
3. A second coder independently codes 25 % of sessions, and we report Cohen's κ.
4. Then each predictor's output is mapped to the same (page, element, type) records. An element counts as matched if the predictor flagged it, or flagged a group that includes it, with a compatible type (vision / motor / understanding / hearing).

## 7. Analysis (pre-registered; code in `analysis/analyze.ts`)

**Units.** For precision and recall, the unit is the (page, element) problem. Ground truth is "observed for at least one participant". As a sensitivity analysis, we also use "observed for at least 2 participants".

**Precision.** Of the elements a predictor flags on the tested pages, the fraction with an observed problem. It is computed only on the elements involved in the tasks (the task-relevant region), since participants never visit the rest of the page.

**Recall.** Of the observed problems, the fraction the predictor flagged.

**Uncertainty.** 95 % CIs by **cluster bootstrap**: resample participants, and within them pages, 10 000 times. Predictors are compared by the bootstrap distribution of the difference.

**Task success.** Logistic regression of success (yes = 1; partial or no = 0) on the page's age-anything score for that participant's profile. We report the AUC with a bootstrap CI.

**Reporting.**
- Every number comes with its n and CI.
- Figures are made by `analysis/figures.ts` from the data files only.
- The paper (`paper/`) is written from these outputs, never from expectations.

## 8. Data handling

- No names, faces, voices or screen recordings are stored. If an audio recording is used for coding, it requires explicit separate consent and is deleted after coding.
- Data lives in CSV files on an encrypted laptop and is shared only as the de-identified CSVs (age band, not exact age).
- Participants may withdraw their data until the analysis is frozen (date stated on the consent form).

## 9. Ethics: before recruiting

This kit is not a substitute for ethics review. Before recruiting:

1. Find a supervising adult researcher, such as a teacher, a university faculty member, or a clinical educator not involved in recruitment.
2. Submit this protocol and the consent forms to an ethics board: a school or university IRB or ethics committee. In Japan, the relevant ethics guidelines for research involving people apply, through the host institution's committee.
3. Pre-register the hypotheses and analysis (e.g. on OSF) and record the link here: `PLACEHOLDER: pre-registration URL`.
4. Pilot the procedure with one volunteer (data not used).
