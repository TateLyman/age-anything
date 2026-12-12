# age-anything: standards and guideline research for older-adult usability

Compiled: 2026-12-12. Scope: Japan first, plus global sources.

**Verification labels used below**
- **VERIFIED**: fetched from the primary source in this session (the URL is given).
- **VERIFIED (secondary)**: confirmed only from a reputable secondary source, which is named.
- **UNVERIFIED**: could not be fetched or confirmed. Do not cite it as fact until someone checks it.

Paywalled standards (JIS, ISO) were not read in full. Where values come from a public excerpt or summary, the source is named.

---

## 1. WCAG 2.2 success criteria most relevant to older adults

**Normative source (VERIFIED):** W3C Recommendation *Web Content Accessibility Guidelines (WCAG) 2.2*, 12 December 2024 edition (REC-WCAG22-20241212). It was first published as a Recommendation in October 2023.
- Spec: https://www.w3.org/TR/WCAG22/
- Understanding index: https://www.w3.org/WAI/WCAG22/Understanding/
- All 39 Understanding URLs in the table below returned HTTP 200 on 2026-12-12.
- WCAG 2.2 removes SC 4.1.1 Parsing ("obsolete and removed").
- ISO/IEC 40500:2025 (Edition 2, 2025-09) is the **October 2023** text of WCAG 2.2, not the December 2024 text ([W3C news, 21 Oct 2025](https://www.w3.org/WAI/news/2025-10-21/wcag22-iso)).

Definitions that matter for checks (VERIFIED, WCAG 2.2 glossary):
- **Large-scale text** is at least 18 pt, or 14 pt bold, "or font size that would yield equivalent size for Chinese, Japanese and Korean (CJK) fonts". In CSS, 18 pt is about 24 px and 14 pt is about 18.67 px.
- A **cognitive function test** is "a task that requires the user to remember, manipulate, or transcribe information", such as memorising a password, transcribing characters, or solving a puzzle.

Understanding URLs follow the pattern `https://www.w3.org/WAI/WCAG22/Understanding/<slug>`.

| SC | Name | Level | Threshold / rule (as a check) | Why it matters for older adults | Understanding slug |
|---|---|---|---|---|---|
| 1.2.2 | Captions (Prerecorded) | A | Captions for all prerecorded audio in synchronized media, unless the media is a labelled alternative for text | Age-related hearing loss (presbycusis) | `captions-prerecorded` |
| 1.4.2 | Audio Control | A | Audio that plays automatically for **more than 3 s** must have pause/stop, or volume control independent of the system | Hearing aids; distraction | `audio-control` |
| 1.4.3 | Contrast (Minimum) | AA | Text **4.5:1**; large text **3:1** (logos and incidental text exempt) | Reduced contrast sensitivity | `contrast-minimum` |
| 1.4.6 | Contrast (Enhanced) | AAA | Text **7:1**; large text **4.5:1** | Same; recommended for senior-targeted services | `contrast-enhanced` |
| 1.4.4 | Resize Text | AA | Text resizable to **200%** without assistive technology and without loss of content or function (captions and images of text exempt) | Presbyopia | `resize-text` |
| 1.4.8 | Visual Presentation | AAA | For blocks of text: user-selectable foreground and background colours; width **≤ 80 characters (≤ 40 for CJK)**; not justified; line spacing **≥ 1.5** within paragraphs; paragraph spacing **≥ 1.5 × line spacing**; resizable to 200% without horizontal scrolling | Reading fatigue. The CJK 40-character limit is directly usable for Japanese text | `visual-presentation` |
| 1.4.10 | Reflow | AA | No two-dimensional scrolling at **320 CSS px** wide (vertical scrolling content) or **256 CSS px** high (horizontal), except where 2-D layout is essential | Zoomed viewing (400% of 1280 px) | `reflow` |
| 1.4.11 | Non-text Contrast | AA | UI component boundaries and states, and meaningful graphics, **≥ 3:1** against adjacent colours | Faint input borders and icons | `non-text-contrast` |
| 1.4.12 | Text Spacing | AA | No loss of content when the user sets line height **1.5×** font size, paragraph spacing **2×**, letter spacing **0.12×**, word spacing **0.16×** (exception for languages/scripts that do not use a property) | User stylesheets and readability tools | `text-spacing` |
| 1.4.13 | Content on Hover or Focus | AA | Extra content must be dismissible, hoverable and persistent | Tremor; slow pointer movement | `content-on-hover-or-focus` |
| 2.2.1 | Timing Adjustable | A | Each time limit can be turned off, adjusted to at least 10× the default, or extended (warned with **≥ 20 s** to respond, at least 10 extensions); exceptions for real-time, essential, and limits over 20 h | Slower task completion (see §4 NN/g data) | `timing-adjustable` |
| 2.2.2 | Pause, Stop, Hide | A | Moving, blinking or scrolling content that starts automatically and lasts **more than 5 s** must be pausable, stoppable or hideable; auto-updating content likewise | Distraction; carousels | `pause-stop-hide` |
| 2.2.6 | Timeouts | AAA | Warn users how long inactivity can last before data is lost, unless data is kept for **more than 20 h** | Session expiry in banking and government forms | `timeouts` |
| 2.3.1 | Three Flashes or Below Threshold | A | No more than **3 flashes in any 1 s**, or flashes below the general and red flash thresholds | Photosensitivity | `three-flashes-or-below-threshold` |
| 2.3.3 | Animation from Interactions | AAA | Motion triggered by interaction can be disabled unless essential (for example, by honouring `prefers-reduced-motion`) | Vestibular sensitivity | `animation-from-interactions` |
| 2.4.2 | Page Titled | A | Descriptive page titles | Orientation | `page-titled` |
| 2.4.4 | Link Purpose (In Context) | A | Link purpose can be determined from the link text, or the text plus its context | Avoid vague "click here" links | `link-purpose-in-context` |
| 2.4.5 | Multiple Ways | AA | More than one way to locate a page within a set | Older users search more (NN/g) | `multiple-ways` |
| 2.4.6 | Headings and Labels | AA | Headings and labels describe their topic or purpose | Scanning | `headings-and-labels` |
| 2.4.7 | Focus Visible | AA | A keyboard focus indicator is visible | Keyboard users | `focus-visible` |
| 2.4.11 | Focus Not Obscured (Minimum) | AA | A focused component is not **entirely** hidden by author content (sticky headers, cookie banners) | Common with large zoom | `focus-not-obscured-minimum` |
| 2.4.13 | Focus Appearance | AAA | Focus indicator at least as large as a **2 CSS px** perimeter, with **≥ 3:1** change between focused and unfocused states | Low vision | `focus-appearance` |
| 2.5.1 | Pointer Gestures | A | Multipoint or path-based gestures need a single-pointer alternative without a path, unless essential | Arthritis, tremor | `pointer-gestures` |
| 2.5.2 | Pointer Cancellation | A | No action on the down-event, or the action can be aborted or undone | Accidental taps | `pointer-cancellation` |
| 2.5.3 | Label in Name | A | The accessible name contains the visible label | Voice control | `label-in-name` |
| 2.5.7 | Dragging Movements | AA | Any dragging function can also be done with a single pointer without dragging, unless essential | Sliders, maps, reorder lists | `dragging-movements` |
| 2.5.8 | Target Size (Minimum) | AA | Targets **≥ 24 × 24 CSS px**, except: **Spacing** (undersized targets are placed so that a **24 CSS px diameter circle** centred on each target's bounding box does not intersect another target or another undersized target's circle); **Equivalent** control on the same page; **Inline** in a sentence or limited by line-height; **User-agent control**; **Essential** or legally required | Dexterity decline | `target-size-minimum` |
| 2.5.5 | Target Size (Enhanced) | AAA | Targets **≥ 44 × 44 CSS px** (exceptions: equivalent, inline, user-agent control, essential) | Recommended baseline for senior-facing UIs | `target-size-enhanced` |
| 3.1.5 | Reading Level | AAA | If text needs reading ability above **lower secondary education** level (after removing proper names and titles), provide supplemental content or a simpler version | Cognitive load. For Japanese, see やさしい日本語 (§5) | `reading-level` |
| 3.2.3 / 3.2.4 | Consistent Navigation / Identification | AA | Repeated navigation keeps the same relative order; the same function has the same label | Learned layouts | `consistent-navigation` |
| 3.2.6 | Consistent Help | A | When help mechanisms (human contact details, a contact mechanism, self-help, or a fully automated contact) repeat across pages, they appear in the **same relative order** | Finding phone support | `consistent-help` |
| 3.3.1 | Error Identification | A | Errors are identified and described in text | Hard-to-see errors | `error-identification` |
| 3.3.2 | Labels or Instructions | A | Labels or instructions are provided for input | Placeholder-only labels | `labels-or-instructions` |
| 3.3.3 | Error Suggestion | AA | Suggest corrections when known | NN/g: be forgiving of input formats | `error-suggestion` |
| 3.3.4 | Error Prevention (Legal, Financial, Data) | AA | Submissions are reversible, checked, or confirmed | Fraud and mis-payment risk | `error-prevention-legal-financial-data` |
| 3.3.5 | Help | AAA | Context-sensitive help is available | | `help` |
| 3.3.7 | Redundant Entry | A | Information already entered in the same process is auto-populated or selectable (exceptions: essential, security, no longer valid) | Memory load | `redundant-entry` |
| 3.3.8 | Accessible Authentication (Minimum) | AA | No cognitive function test in any authentication step unless there is an alternative, a mechanism to help (for example, paste or a password manager), **object recognition**, or **personal content** | Password and CAPTCHA burden. Blocking paste fails this SC | `accessible-authentication-minimum` |
| 3.3.9 | Accessible Authentication (Enhanced) | AAA | Same as 3.3.8, but without the object-recognition and personal-content exceptions | | `accessible-authentication-enhanced` |

Notes:
- All thresholds in this table, including the 2.2.1 details (10×, 20 s, 10 extensions, 20 h), were VERIFIED against the Recommendation text on 2026-12-12.
- W3C WAI's mapping page for older users, *Developing Websites for Older People*, maps needs to **WCAG 2.0** SCs and was last reviewed in January 2018. See §4.

---

## 2. WCAG 3 status (as of 2026-12-12)

**VERIFIED** from the W3C publication history page: https://www.w3.org/standards/history/wcag-3.0/

- **Latest publication:** Working Draft of **10 September 2026**, https://www.w3.org/TR/2026/WD-wcag-3.0-20260910/
- **Earlier drafts:** First Public WD 21 Jan 2021; WDs on 8 Jun 2021, 7 Dec 2021, 24 Jul 2023, 16 May 2024, 28 May 2024, 12 Dec 2024, 4 Sep 2025, and 3 Mar 2026.
- WCAG 3 is still a Working Draft. It is not a Candidate Recommendation and has no legal force. Laws and procurement rules still reference WCAG 2.x.

**Conformance model in the 10 Sep 2026 WD (VERIFIED, read from the draft):**
- There are no A/AA/AAA levels. Requirements are typed **core**, **supplemental**, or **assertion**. Conformance means all **core** requirements in scope are met.
- An exploratory "reporting tiers" section lists cumulative tiers: Avoid physical harm → Foundational access → Conformance → **Bronze** → **Silver** → **Gold**. The number of supplemental requirements and assertions needed for each tier is still TBD.
- The draft says content that conforms to WCAG 2.2 A and AA "is expected to meet most of the minimum conformance level".

**Contrast and APCA (VERIFIED):**
- The 10 Sep 2026 WD has the requirements "Text contrast sufficient (minimum/enhanced)" under Guideline **2.2.1 Text appearance**.
- Their text reads "meets @@[contrast measure to be determined]".
- An editor's note says "**The contrast algorithm used in WCAG 3 is yet to be determined.**"
- APCA is **not named** in the current draft.
- On history: APCA and "Visual contrast of text" appeared in the 2021 drafts and were removed by the **24 July 2023** WD. Sources: VERIFIED (secondary) [Adrian Roselli, "WCAG3 Contrast as of April 2026"](https://adrianroselli.com/2026/04/wcag3-contrast-as-of-april-2026.html) and the absence of APCA from the current WD. The Working Group's official reason for removal is UNVERIFIED.

**Older-adult-relevant WCAG 3 requirements in the 10 Sep 2026 WD (VERIFIED, abridged):**
- **Text appearance (2.2.1):**
  - "Text size adjustable": text can be increased to at least **200%** of the platform's default body-text size.
  - Line height, margins and line length are still `@@` (values TBD).
  - Text must be legible at **320 CSS px** without scrolling in the reading direction.
- **Clear language (2.2.3):**
  - Abbreviations explained (core).
  - **Summaries available for continuous text of 300+ words** (core).
  - Common words used (supplemental; applies to languages with more than 1,500 words).
  - Non-literal language explained, no nested clauses, no unnecessary words (all supplemental).
- **Pointer input (2.4.3):** Simple pointer input available (core). The pointer must be at least the platform default size and meet non-text contrast (core). This extraction found **no target-size px value**.
- **Authentication (2.4.6 / 2.9.1):**
  - Biometrics not the only method (core).
  - Voice identification not the only method (core).
  - **Cognitive test alternatives available** (core).
- **Adequate time (2.9.2):** Timeout adjustable, no time limits, and time limits conveyed are all supplemental. "No unnecessary time limits" is an assertion.
- **Error handling (2.5):**
  - Errors identified, associated with the field, and preventable are core.
  - Supplemental: suggestions, errors indicated in multiple ways ("at least two of: a consistent symbol, a differentiating colour, or a text indication"), persistent messages, collocated messages, validation on blur or submit.
- **Help (2.11.1):** consistent and contextual help, plus an explanation for disabled controls.

**Timeline:** Secondary blogs predict CR around 2027–28 and a Recommendation around 2029–2030. These predictions are UNVERIFIED and not from W3C. The W3C WAI WCAG 3 intro is at https://www.w3.org/WAI/standards-guidelines/wcag/wcag3-intro/ (not re-fetched).

**Recommendation for age-anything:** Implement WCAG 2.2 contrast (the relative-luminance ratio) as the normative check. APCA can be shown, if desired, only as an informative "perceptual" hint, clearly labelled as not part of any W3C standard.

---

## 3. Japan: JIS X 8341-3, the anti-discrimination law, and government guidance

### 3.1 JIS X 8341-3:2016 (VERIFIED)

**Status and alignment**
- Full title: JIS X 8341-3:2016 高齢者・障害者等配慮設計指針－情報通信における機器，ソフトウェア及びサービス－第3部：ウェブコンテンツ. It was revised and published (改正公示) on **22 March 2016**.
- It is technically identical to **ISO/IEC 40500:2012**, which is identical to **WCAG 2.0**. Source: 総務省「みんなの公共サイト運用ガイドライン（2024年版）」 §1.4, which shows "WCAG2.0 = ISO/IEC 40500:2012 = JIS X 8341-3:2016".
- It has 61 success criteria. Levels A and AA together contain **38** SCs (総務省 2024年版).

**Conformance levels and declarations**
- The conformance levels are A, AA and AAA (same as WCAG 2.0).
- WAIC's 「ウェブコンテンツのJIS X 8341-3:2016 対応度表記ガイドライン」 (April 2021 edition) defines three declaration labels: https://waic.jp/docs/jis2016/compliance-guidelines/202104/ (VERIFIED)
  - **準拠**: all target-level SCs are confirmed by testing, and the test results are published.
  - **一部準拠**: some SCs are met; publishing results is optional; a statement of future plans is required.
  - **配慮**: no testing is required; the target level or the SCs referenced must be stated.
  - All three labels require a published accessibility policy.
- 総務省's guideline uses only 準拠 and 一部準拠.

**Revision toward WCAG 2.2 (status as of 2026-12-12)**
- **ISO/IEC 40500:2025** (WCAG 2.2, October 2023 text) was published in September 2025, and W3C announced it on 21 October 2025. Sources: [W3C](https://www.w3.org/WAI/news/2025-10-21/wcag22-iso); WAIC, https://waic.jp/news/20260608/.
- The **JIS X 8341-3改正原案作成委員会** was launched on **30 October 2025** to align the JIS with ISO/IEC 40500:2025. Source: VERIFIED (secondary) [ミツエーリンクス blog, 13 Nov 2025](https://www.mitsue.co.jp/knowledge/blog/a11y/202511/13_1624.html).
- On **8 June 2026** WAIC updated its WCAG 2.2 Japanese translation as reference material for the JIS draft. The update renamed 35 guideline and SC names; for example, 1.4.1 色の使用 became 色の用途, and 3.1 読み取り可能 became 判読可能. WAIC states the translation will not become the JIS text as-is. Sources: VERIFIED https://waic.jp/news/20260608/ ; translation at https://waic.jp/translations/WCAG22/.
- **No revised JIS X 8341-3 had been published (公示) as of the latest sources found.**
  - A Cultive column (updated 24 Nov 2026) says the 公示日 and final text are undecided.
  - An A.A.O. column (1 May 2026) says 公示 is possible within 令和8年度 (by March 2027) "if drafting goes smoothly".
  - Other secondary sources say 2027, and 2028 at the latest.
  - **Publication date: UNVERIFIED.** Check JISC (https://www.jisc.go.jp/) for 公示.
- Expected impact (総務省 2024年版, VERIFIED): SCs grow from **61 → 86**. A+AA SCs needed for AA 準拠 grow from **38 → 55**.

### 3.2 障害者差別解消法 amendment (VERIFIED)

- The amendment was promulgated in **June 2021** and took effect on **1 April 2024**.
- **合理的配慮の提供** by businesses (事業者) changed from a **努力義務** (best-efforts duty) to a **法的義務** (legal duty).
- **環境の整備** remains a 努力義務 for both government bodies and businesses. This pre-emptive environmental improvement explicitly includes 情報アクセシビリティの向上 such as web accessibility.
- Sources:
  - 内閣府 障害者白書 令和6年版: https://www8.cao.go.jp/shougai/whitepaper/r06hakusho/gaiyou/h01.html
  - Press release: https://www.cao.go.jp/press/new_wave/20240520.html
  - Law portal: https://www8.cao.go.jp/shougai/suishin/sabekai.html
- **Implication for age-anything:** findings that touch information accessibility can be framed as 環境の整備 (best-efforts duty). Individual requests for accommodation are legally mandatory for 事業者 once requested. The law covers people with disabilities; it does not cover "older people" as such. Many age-related impairments qualify only when they amount to a disability.

### 3.3 デジタル庁「ウェブアクセシビリティ導入ガイドブック」 (VERIFIED)

- Page: https://www.digital.go.jp/resources/introduction-to-web-accessibility-guidebook
- Latest version: **2025年10月16日**. On that date it was incorporated into デジタル社会推進標準ガイドライン as an Informative (参考) document.
- Earlier versions: 2024-03-29 (added §4.3 on smartphone accessibility), 2023-11-10, and back to 2022-12.
- PDF: https://www.digital.go.jp/assets/contents/node/basic_page/field_ref_resources/08ed88e1-d622-43cb-900b-84957ab87826/bf5f4482/20251016_introduction_to_web_accessibility.pdf (path from the page; host assumed to be www.digital.go.jp)
- It references JIS X 8341-3:2016. The page text does not use the word 高齢者.

**Related: デジタル庁デザインシステム (DADS) typography** (VERIFIED, https://design.digital.go.jp/dads/foundations/typography/)
- Body and UI text: **≥ 16 CSS px** baseline. Sizes **< 14 CSS px are in principle not allowed**; 14 px is limited to cases such as footers.
- Long-form body line-height: **≥ 1.5**, typical 1.6–1.75.
- Fonts: Noto Sans JP, with weights 400 and 700.

### 3.4 総務省「みんなの公共サイト運用ガイドライン」 (VERIFIED)

- Latest: **2024年版**. The PDF's creation metadata is August 2025; the web page gives no exact date.
- Page: https://www.soumu.go.jp/info-accessibility-portal/webaccessibility/guideline/
- PDF: https://www.soumu.go.jp/info-accessibility-portal/webaccessibility/assets/documents/webaccessibility/guideline/guideline_2024.pdf (183 pp.)

What the 2024 edition requires (§3.5 期限):
- Public bodies must reach **JIS X 8341-3:2016 適合レベルAA 準拠**, with testing and published results, "速やかに".
- New sites must be AA 準拠 at build time and should follow WCAG 2.2 SCs as far as possible ahead of the JIS revision.
- Bodies check themselves annually with the 取組確認・評価表 and publish the results by fiscal year-end.
- The 2016 edition's deadline was "遅くとも2017年度末までに AA 準拠".
- Once the revised JIS is published, bodies are to follow it.

---

## 4. Older-adult-specific design guidance

### 4.1 W3C WAI (VERIFIED)

**"Older Users and Web Accessibility: Meeting the Needs of Ageing Web Users"**
- URL: https://www.w3.org/WAI/older-users/ (updated 20 November 2025)
- Main position: designing for older users is largely the same as designing for people with disabilities, so WCAG covers most needs.
- Impairments listed:
  - Vision: contrast sensitivity, colour perception, near focus.
  - Physical: dexterity, fine motor control.
  - Hearing: high-pitched sounds, separating sounds from background music.
  - Cognitive: short-term memory, concentration, distraction.
- The page gives no prevalence numbers; it points to the literature review.

**"Developing Websites for Older People: How WCAG 2.0 Applies"**
- URL: https://www.w3.org/WAI/older-users/developing/ (reviewed and current as of 1 January 2018; maps to **WCAG 2.0** only)
- Needs mapped to SCs:
  - Text size → 1.4.4
  - Text style and layout → 1.4.8
  - Colour and contrast → 1.4.1, 1.4.3, 1.4.6
  - Multimedia → 1.2.x, 1.4.7
  - CAPTCHA → 1.1.1
  - Links → 2.4.4, 2.4.9, 2.4.7
  - Navigation → 2.4.2, 2.4.5, 2.4.8
  - Mouse use → 1.1.1, 1.4.4, 2.4.7, 3.3.2
  - Keyboard → 2.1.x, 2.4.1, 2.4.3
  - Distractions → 1.4.2, 2.2.2, 2.2.4
  - Time → 2.2.1, 2.2.3
  - Page organisation → 1.4.8, 2.4.6, 2.4.10
  - Language → 3.1.3, 3.1.4, 3.1.5
  - Consistency → 3.2.3, 3.2.4
  - Pop-ups → 3.2.1, 3.2.5
  - Forms → 3.2.4, 3.3.1–3.3.6
- The page recommends meeting all A and AA criteria.
- **Gap:** it predates the new WCAG 2.1 and 2.2 SCs that matter most for age (target size, reflow, text spacing, dragging, authentication, redundant entry, consistent help). age-anything should add these itself.

**Literature review:** *Web Accessibility for Older Users: A Literature Review*, https://www.w3.org/TR/wai-age-literature/ (W3C WG Note, 2008; not re-read).

### 4.2 NIA / NLM "Making Your Website Senior Friendly"

- **Current availability (VERIFIED 2026-12-12):**
  - The original NLM checklist `https://www.nlm.nih.gov/pubs/checklist.pdf` returns **404**.
  - The NIA URL `https://www.nia.nih.gov/health/publication/making-your-website-senior-friendly` returns **405** to automated clients.
  - The Internet Archive has the NLM PDF (snapshot 2019-01-04), but it could not be fetched from this environment.
- **Content: UNVERIFIED.** It is widely described as ~25 guidelines for users 60+, revised March 2009. The often-quoted items below are from memory and secondary summaries and were not verified in this session:
  - 12- or 14-point type for body text
  - sans-serif typefaces
  - medium or bold weight
  - upper- and lower-case text (avoid all caps)
  - double-spaced body text
  - left-justified text
  - avoid yellow/blue/green in close proximity
  - single mouse clicks
  - avoid automatically scrolling text
  - use pull-down menus sparingly
- **Related verified source:** the ACL / Nutrition and Aging Resource Center tip sheet *Basic Tips on Web Design for an Older Adult Audience* (created March 2023). It cites the NIA guide and says text "**should be at least 14-point**" with fonts such as Arial, Calibri, Verdana and Tahoma. It also recommends:
  - clear contrast
  - short paragraphs and bullet lists
  - captions and transcripts
  - links in a different colour and underlined (underline nothing else)
  - large buttons
  - mobile-friendly design
  - Source: https://acl.gov/sites/default/files/nutrition/BasicTipsOnWebDesignForAnOlderAdultAudience.pdf

### 4.3 Nielsen Norman Group

**"Usability for Senior Citizens: Improved, But Still Lacking"** (J. Nielsen, 28 May 2013), https://www.nngroup.com/articles/usability-seniors-improvements/ (VERIFIED)

| Metric | Seniors 65+ (2002) | Seniors 65+ (2013) | Users 21–55 (2013) |
|---|---|---|---|
| Success rate | 52.5% | 55.3% | 74.5% |
| Time on task | 9:58 | 7:49 | 5:28 |
| Errors per task | 4.6 | 2.4 | 1.1 |
| Satisfaction (1–7) | 3.7 | 4.1 | 4.6 |

Other findings from the same article:
- "Users aged 65 and older are **43% slower** at using websites than users aged 21–55."
- Seniors were almost twice as likely to give up.
- They blamed themselves for problems 90% of the time (younger users: 58%).
- They used web-wide search 51% more.
- Sample: 44 seniors (2002) and 31 seniors (2013), with control groups of 20; testing included sites in Japan.

Recommendations from the article:
- Default text of **at least 12 pt**, and let users enlarge it.
- Large links and buttons, with white space between links.
- Avoid pull-down and hierarchical menus that need precise pointing.
- Different colours for visited and unvisited links.
- Forgiving input formats (accept hyphens and parentheses in phone and card numbers).
- Clear error messages placed where they will not be missed.
- Stable navigation.

**"Usability for Older Adults: Challenges and Changes"** (Lexie Kane, 8 Sep 2019), https://www.nngroup.com/articles/usability-for-senior-citizens/ (VERIFIED)
- Barriers: tiny text, small tap targets, lightly coloured UI text, inflexible inputs, and missed or unclear errors.
- Web-use ability declines about **0.8% per year between ages 25 and 60**.
- 73% of US adults 65+ were online in 2019 (Pew, as cited).
- The article gives no numeric font, target or contrast thresholds.

**Report "UX Design for Seniors (Ages 65 and older)", 3rd edition**, https://www.nngroup.com/reports/senior-citizens-on-the-web/ (VERIFIED)
- 87 guidelines, 214 pages.
- Three research rounds over 19 years with 123 seniors aged 65–89 in six countries.
- The report itself is paid and was not read. Its publication year is not stated on the page; around 2019 is UNVERIFIED.

### 4.4 UK GOV.UK / GDS

- **GOV.UK Design System type scale** (VERIFIED, https://design-system.service.gov.uk/styles/type-scale/): body text `govuk-body` is **19 px / 25 px line-height** on large and small screens; the smallest style `govuk-body-s` is 16/20 px.
- **Service Standard point 5**, "Make sure everyone can use the service" (assisted digital, no exclusion for lack of skills or access): https://www.gov.uk/service-manual/service-standard/point-5-make-sure-everyone-can-use-the-service
- GDS blog, Dec 2025: the Service Manual is being revised for digital inclusion. https://gds.blog.gov.uk/2025/12/10/designing-public-services-that-work-for-everyone
- No dedicated GOV.UK "designing for older people" page with numeric rules was found (UNVERIFIED that none exists).

### 4.5 Japanese and ISO ergonomic standards for older adults

**JIS S 0032:2003** 高齢者・障害者配慮設計指針－視覚表示物－日本語文字の最小可読文字サイズ推定方法 (VERIFIED from the public excerpt at https://kikakurui.com/s/S0032-2003-01.html)
- Scope:
  - Minimum legible size of a single Japanese character (hiragana, katakana, Arabic numerals, kanji) in Mincho or Gothic.
  - Dark text on a light, high-contrast background.
  - Dot-matrix displays excluded.
- Conditions covered: ages **10–80**, viewing distance **0.2–100 m**, background luminance **0.01–3,000 cd/m²**.
- Criterion: **≥ 80% correct reading** by people without eye disease.
- Method:
  1. Look up base visual acuity V0 by age and distance at 100 cd/m².
  2. Correct for luminance: V = k·V0.
  3. Compute the size coefficient S = D/V, where D is distance in metres.
  4. Minimum legible size P_min = a·S + b, where a and b come from a table by typeface, character type and **kanji stroke class (5–10画, 11–15画)**. Strokes 1–4 are treated as 5–10; 16+ as 11–15.
- Worked example in the standard: age 68, distance 0.5 m, 10 cd/m², Gothic kanji with 8 strokes → **17.3 pt**.
- The coefficient tables did not survive the excerpt. Buy the standard to implement it.

**ISO 24509:2019**, *Ergonomics — Accessible design — A method for estimating minimum legible font size for people at any age*
- The international counterpart of the same method; Annex F covers other languages. Confirmed in 2025.
- Source: VERIFIED (secondary, search snippets of https://www.iso.org/standard/69766.html; iso.org returned 403 to curl).
- Whether it is formally IDT/MOD with JIS S 0032 is UNVERIFIED.

**Research basis** (VERIFIED, AIST): 佐川賢・倉片憲治「高齢者でも読める文字サイズはどのように決定できるか」, *Synthesiology* 6(1):34–44, 2013. https://www.aist.go.jp/pdf/aist_j/synthesiology/vol06_01/vol06_01_p34_p44.pdf
- Main factors: age, viewing distance, luminance; then character design (typeface, strokes).
- It describes the development of the domestic and international standards.

**JIS S 0033:2006** 高齢者・障害者配慮設計指針－視覚表示物－年齢を考慮した基本色領域に基づく色の組合せ方法 (VERIFIED excerpt, https://kikakurui.com/s/S0033-2006-01.html)
- Basic colour regions for a young group (20s) and an older group (**60s–70s**). People in their 50s and older may use the older-group tables.
- Two lighting conditions: photopic (~500 lx) and mesopic (~0.5 lx).
- Combination tables rate pairs ◎ very distinguishable / ○ distinguishable / △ low.
- No numeric lightness-difference rule.
- Not applicable to colour-vision deficiency.

**ISO 24505:2016**, colour combinations accounting for age-related changes in colour vision
- Superseded by **ISO 24505-1:2025**, *Part 1: Colour combinations for young and older people without visual impairments* (2025-09).
- Source: VERIFIED (secondary, ISO catalogue snippets).

**Using these in age-anything:** a web check can estimate whether rendered CSS px text meets the JIS S 0032 / ISO 24509 minimum. Inputs: assumed age (for example 70), viewing distance (0.4–0.5 m for phone/PC), and CSS px → physical size via device px density. This needs the a/b coefficients from the paid standard, so until then treat it as **UNVERIFIED / not implementable**.

**JIS Z 8071:2017**, 規格におけるアクセシビリティ配慮のための指針 / *Guide for addressing accessibility in standards*
- The JIS counterpart of **ISO/IEC Guide 71:2014** (2nd ed., 2014-12-01).
- The correspondence is VERIFIED (secondary: matching titles in standards catalogues). The IDT degree is UNVERIFIED.
- It is meta-guidance for standards writers, not a source of UI thresholds.

### 4.6 Japanese industry and government material

**らくらくスマートフォン** (FCNT; sold via docomo, and since 2024 also via Y!mobile and SIM-free)
- Documented design ideas (VERIFIED secondary):
  - らくらくタッチパネル, with a button-like press feel to reduce mis-taps
  - a simple home screen with large basic functions
  - a physical-style home button
- Sources: https://www.docomo.ne.jp/corporate/csr/social/hearty/product/ ; ITmedia interviews (Dec 2024, Aug 2025).
- **No public numeric specs** (font px, target mm) were found (UNVERIFIED).

**Company older-adult web guidelines:** no public older-adult-specific web design guideline with numeric rules was found for 富士通, NTT or Yahoo Japan (LINEヤフー) (UNVERIFIED that none exists). LINEヤフー's web accessibility policy (1 Sep 2025) targets JIS X 8341-3:2016 AA plus some WCAG 2.1 SCs: https://www.lycorp.co.jp/ja/company/accessibility-statement/

**総務省 デジタル活用支援推進事業 (smartphone classes for older people)**
- Ran 令和3–7年度 and **ended in FY2025 (令和7年度)**. Teaching materials remain published.
- Source: VERIFIED (secondary, search snippets of https://www.soumu.go.jp/main_sosiki/joho_tsusin/b_free/b_free03b.html)
- Its basic-course topics (power and buttons, phone, camera; applied: マイナポータル, online medical care) are a good source of **task scenarios** for age-anything.

---

## 5. Japanese typography for older readers

**JLREQ**, *Requirements for Japanese Text Layout*, W3C WG Note, 11 August 2020, https://www.w3.org/TR/jlreq/ (VERIFIED)
- §2.4.2: "Generally **9 point** (about 3.2 mm) type is common" for books; the minimum is 8 pt except in dictionaries.
- **Line gap:** "It is common that the line gap for the kihon-hanmen is set to a value between **half-em** spacing and **one em** spacing … one em spacing or close to it is more appropriate when the line length is longer than **35 characters**."
  - In CSS terms, line-height is **1.5–2.0**, and about 2.0 for lines longer than 35 characters.
- Line length should be an integer multiple of the character size. JLREQ gives no readability maximum; use WCAG 1.4.8 (**≤ 40 CJK characters**, AAA).
- **Ruby (§3.3.3):** ruby is in principle **half the base size**. "There are cases where the body size is **twelve points in books designed for infants or aged people**. In these cases, the size of ruby can be six points."
  - Below about 7 pt base size, ruby becomes illegible and other annotation methods are advised.
  - Kanji compounds should have ruby on all characters, not only the difficult one.

**Minimum legible kanji size by age and strokes:** see JIS S 0032 / ISO 24509 (§4.5). The example in the standard (age 68, 0.5 m, dim 10 cd/m², 8-stroke Gothic kanji) is **17.3 pt**, which is far above the 9–10.5 pt common in print.
- An Aichi industrial-research newsletter (2007) reports **~16.6 pt** for 5–10-stroke kanji at age 70, 0.5 m, 60 cd/m². This is UNVERIFIED: the PDF text could not be extracted, so the figure comes only from a search snippet.

**やさしい日本語:** 出入国在留管理庁・文化庁「在留支援のためのやさしい日本語ガイドライン」(2020年8月)
- Page: https://www.moj.go.jp/isa/support/portal/plainjapanese_guideline.html
- PDF: https://www.moj.go.jp/isa/content/930006072.pdf
- Both return **403** to automated clients, so they were not read directly.
- Structure (VERIFIED from a Yamaguchi Prefecture summary deck): three steps:
  1. 日本人にわかりやすい文章: organise and filter information; if listing **three or more items, use bullet points**.
  2. 外国人にもわかりやすい文章: avoid passive and causative forms; use simple words; watch loanwords (外来語); **limit the amount of kanji and add furigana**.
  3. Check comprehension with Japanese teachers or foreign residents.
- The guideline notes やさしい日本語 is also used for older people and people with disabilities.
- Specific numeric rules (for example, maximum sentence length) are **UNVERIFIED**.

**Recommended Japanese UI body sizes**
- デジタル庁 DADS: **≥ 16 CSS px** body and UI, < 14 px in principle not allowed, line-height ≥ 1.5 (1.6–1.75 typical) (VERIFIED, §3.3).
- GOV.UK: 19 px (VERIFIED).
- NN/g (2013): ≥ 12 pt (= 16 CSS px) for senior-targeted sites (VERIFIED).

**UD (universal design) fonts**
- **BIZ UDゴシック / BIZ UD明朝** (Morisawa):
  - Bundled with Windows 10 from version 1809 (Oct/Nov 2018).
  - Released on Google Fonts under **SIL OFL 1.1** (Google Fonts blog, April 2022: https://fonts.googleblog.com/2022/04/morisawa-biz-universal-design-ud.html).
  - Repo: https://github.com/googlefonts/morisawa-biz-ud-gothic
  - Microsoft docs: https://learn.microsoft.com/ja-jp/typography/font-list/biz-udgothic
  - VERIFIED (secondary, search snippets).
- Fontworks UD fonts publish readability evidence from joint testing with Kyushu University: https://fontworks.co.jp/wp/wp-content/uploads/2019/12/evidence_20190115.pdf (not read).
- No peer-reviewed study specifically validating BIZ UD with older readers was found (UNVERIFIED).

---

## 6. Disaster information and older adults in Japan

**内閣府「避難情報に関するガイドライン」**
- Page: https://www.bousai.go.jp/oukyu/hinanjouhou/r3_hinanjouhou_guideline/
- Major revision May 2021 (令和3年5月), updated Sep 2022. Latest revision **令和8年3月 (March 2026)**, aligned with the new 防災気象情報 (VERIFIED).
- The Disaster Countermeasures Basic Act amendment (令和3年法律第30号) was promulgated 10 May 2021 and took effect **20 May 2021**. It:
  - abolished **避難勧告**
  - set the levels as **Level 3 高齢者等避難**, **Level 4 避難指示** ("Level 4までに必ず避難"), **Level 5 緊急安全確保**
  - made **個別避難計画** for 避難行動要支援者 a municipal **努力義務** (VERIFIED: 内閣府 防災白書 R3, https://www.bousai.go.jp/kaigirep/hakusho/r03/honbun/0b_2s_01_01.html).

**JMA's new 防災気象情報**
- Weather warnings now carry the level number in their names (e.g. 「レベル3大雨警報」).
- New Level-4 **危険警報** (e.g. レベル4土砂災害危険警報) and **レベル5氾濫特別警報**.
- Planned for late May 2026: VERIFIED from the JMA press release https://www.jma.go.jp/jma/press/2512/16a/20251216_taikeiseiri.html.
- Actual start reported as **28–29 May 2026** by secondary sources (tenki.jp, Shizuoka Pref.); the exact date is UNVERIFIED from JMA.
- **Check idea:** disaster pages should show the level number and an action in text, not colour alone (WCAG 1.4.1), with Level 3 explicitly addressed to 高齢者等.

**Local pages (resolved HTTP 200 on 2026-12-12)**
- 仙台市 防災・災害対策: https://www.city.sendai.jp/kurashi/anzen/saigaitaisaku/index.html
- 仙台市 災害に備えて (information channels: 避難情報ウェブサイト, 緊急速報メール, せんだい避難情報電話サービス): https://www.city.sendai.jp/kurashi/anzen/saigaitaisaku/sonaete/haishin/index.html
- 宮城県 防災推進課: https://www.pref.miyagi.jp/soshiki/bousai/index.html
- 宮城県 防災リンク集 (link to 宮城県防災情報ポータル): https://www.pref.miyagi.jp/soshiki/bousai/bousai_link.html
- Note: the Miyagi portal had a Salesforce outage in November 2024 (pref notice).

**Older adults in the Great East Japan Earthquake (2011)**
- **VERIFIED:** 内閣府『平成24年版高齢社会白書』. In Iwate, Miyagi and Fukushima, 15,786 bodies had been recovered by 11 Mar 2012. Of the **15,331 with known age**, **10,085 (65.8%) were 60+**. https://www8.cao.go.jp/kourei/whitepaper/w-2012/zenbun/s1_2_6_07.html
- **VERIFIED:** 『平成23年版防災白書』: "年齢別では60歳以上が約65%を占めており、地域の人口構成比よりも高い割合". https://www.bousai.go.jp/kaigirep/hakusho/h23/bousai2011/html/honbun/1b_1h_1s_2.htm
- **VERIFIED (secondary):** later white papers (2016, 2018) give **66.1%** aged 60+ (e.g. 10,416 of 15,763).
- **VERIFIED:** 震災関連死: **89.5%** were aged 66+ (1,460 of 1,632, as of 31 Mar 2012; 平成24年版高齢社会白書).
- **UNVERIFIED:** "~56% of deaths were 65+". No primary source was found. Use the **60+ ≈ 65–66%** figures above instead.

---

## 7. Age-Readiness Index: proposed seed list (for owner approval; not crawled)

**How this was checked (2026-12-12)**
- Only the home page (or named page) and `/robots.txt` were requested, once each, with an identified non-browser user agent (`age-anything-research/0.1`). No crawling was done.
- Robots verdicts come from Python `urllib.robotparser` for the generic `*` group. Under RFC 9309, a 404 robots.txt means no restrictions.
- 403 responses at the CDN were **not bypassed**: no UA spoofing. Those sites need an owner decision (manual audit, or asking the operator for permission).
- Terms of use were **not** reviewed one by one. Banks and commercial publishers are flagged for review.
- Japanese government sites generally use the 政府標準利用規約 (content reuse); that governs content reuse, not automated access.

Machine-readable copy: `research/seed-list.csv`.

| # | Category | Country | Org | URL | HTTP status (2026-12-12) | robots.txt verdict | Notes / ToS |
|---|---|---|---|---|---|---|---|
| 1 | US government | US | Social Security Administration | https://www.ssa.gov/ | 403 | robots.txt blocked (HTTP 403, likely bot protection) -> UNVERIFIED; get permission | Akamai CDN returned 403 to an identified non-browser client (page and robots.txt). Needs owner-approved access method; do not spoof UA. |
| 2 | US government | US | Medicare (CMS) | https://www.medicare.gov/ | 200 | allowed for generic UA (*) on this path |  |
| 3 | US government | US | USA.gov (GSA) | https://www.usa.gov/ | 200 | allowed for generic UA (*) on this path; Crawl-delay 10s | robots.txt sets Crawl-delay: 10 for *. Respect it. |
| 4 | US government | US | Internal Revenue Service | https://www.irs.gov/ | 200 | allowed for generic UA (*) on this path |  |
| 5 | US government | US | Department of Veterans Affairs | https://www.va.gov/ | 200 | allowed for generic UA (*) on this path |  |
| 6 | US government | US | Administration for Community Living | https://acl.gov/ | 200 | allowed for generic UA (*) on this path |  |
| 7 | US government | US | Eldercare Locator (ACL) | https://eldercare.acl.gov/ | 200 (-> https://eldercare.acl.gov/home) | no robots.txt (HTTP 404) -> allowed per RFC 9309 | Redirects to /home. |
| 8 | JP government | JP | デジタル庁 Digital Agency | https://www.digital.go.jp/ | 200 | allowed for generic UA (*) on this path; Crawl-delay 1s | robots.txt sets Crawl-delay: 1. |
| 9 | JP government | JP | 厚生労働省 MHLW | https://www.mhlw.go.jp/ | 200 (-> https://www.mhlw.go.jp/index.html) | allowed for generic UA (*) on this path |  |
| 10 | JP government | JP | 日本年金機構 Japan Pension Service | https://www.nenkin.go.jp/ | 200 | allowed for generic UA (*) on this path; 1 named UA groups (e.g. ndl-japan) |  |
| 11 | JP government | JP | マイナポータル (デジタル庁) | https://myna.go.jp/ | 302 -> queue page waitingroom.myna.go.jp (200) | DISALLOWED: waiting-room robots.txt has "Disallow: /" for *; myna.go.jp/robots.txt returned 403 | Redirects to a queue (waitingroom.myna.go.jp). Waiting-room robots.txt: "User-agent: * / Disallow: /"; myna.go.jp/robots.txt returned 403. Exclude from automated runs unless the Digital Agency gives permission. |
| 12 | JP government | JP | 総務省 MIC | https://www.soumu.go.jp/ | 200 | allowed for generic UA (*) on this path; 1 named UA groups (e.g. ia_archiver) |  |
| 13 | JP government | JP | 政府広報オンライン | https://www.gov-online.go.jp/ | 200 | allowed for generic UA (*) on this path |  |
| 14 | JP government | JP | 仙台市 City of Sendai | https://www.city.sendai.jp/ | 200 | no robots.txt (HTTP 404) -> allowed per RFC 9309 |  |
| 15 | JP government | JP | 宮城県 Miyagi Prefecture | https://www.pref.miyagi.jp/ | 200 | no robots.txt (HTTP 404) -> allowed per RFC 9309 |  |
| 16 | Health | US | Mayo Clinic | https://www.mayoclinic.org/ | 403 | robots.txt blocked (HTTP 403, likely bot protection) -> UNVERIFIED; get permission | 403 to non-browser client (likely bot protection; not diagnosed further). Commercial publisher: review Terms of Use before any automated access (UNVERIFIED). |
| 17 | Health | US | MedlinePlus (NLM) | https://medlineplus.gov/ | 200 | allowed for generic UA (*) on this path |  |
| 18 | Health | US | National Institute on Aging | https://www.nia.nih.gov/ | 200 | allowed for generic UA (*) on this path |  |
| 19 | Health | US | CDC | https://www.cdc.gov/ | 200 (-> https://www.cdc.gov/index.html) | allowed for generic UA (*) on this path; 3 named UA groups (e.g. EmailSiphon, MindSpider, Roverbot) |  |
| 20 | Health | JP | 国立長寿医療研究センター NCGG | https://www.ncgg.go.jp/ | 200 | allowed for generic UA (*) on this path |  |
| 21 | Health | JP | 健康長寿ネット (長寿科学振興財団) | https://www.tyojyu.or.jp/ | 200 | allowed for generic UA (*) on this path |  |
| 22 | Health | JP | 健康づくりサポートネット (厚労省, 旧e-ヘルスネット) | https://kennet.mhlw.go.jp/ | 200 (-> http://kennet.mhlw.go.jp/home) | robots.txt returned HTML (soft-404) -> no rules; treat as allowed (RFC 9309) but confirm | Old host www.e-healthnet.mhlw.go.jp gave a 502 at the proxy. The successor kennet.mhlw.go.jp redirects HTTPS to http://kennet.mhlw.go.jp/home (a downgrade, worth noting as a finding). robots.txt is an HTML soft-404. |
| 23 | Banking | US | JPMorgan Chase | https://www.chase.com/ | 200 | allowed for generic UA (*) on this path | Public landing page only. Bank ToS commonly restrict automated access: review (UNVERIFIED). |
| 24 | Banking | US | Bank of America | https://www.bankofamerica.com/ | 200 | robots.txt blocked (HTTP 403, likely bot protection) -> UNVERIFIED; get permission | Home page 200; robots.txt 403 (bot protection). Public landing page only. Bank ToS commonly restrict automated access: review (UNVERIFIED). |
| 25 | Banking | US | Wells Fargo | https://www.wellsfargo.com/ | 200 | allowed for generic UA (*) on this path | Public landing page only. Bank ToS commonly restrict automated access: review (UNVERIFIED). |
| 26 | Banking | JP | 三菱UFJ銀行 MUFG Bank | https://www.bk.mufg.jp/ | 200 | allowed for generic UA (*) on this path; 2 named UA groups (e.g. OAI-AdsBot, OAI-SearchBot) | robots.txt has named groups for OpenAI bots; * group is allowed. Public landing page only; review 利用規約 (UNVERIFIED). |
| 27 | Banking | JP | 三菱UFJフィナンシャル・グループ | https://www.mufg.jp/ | 200 | no robots.txt (HTTP 404) -> allowed per RFC 9309 | Holding-company site (not retail banking); prefer bk.mufg.jp for retail. |
| 28 | Banking | JP | 三井住友銀行 SMBC | https://www.smbc.co.jp/ | 200 | allowed for generic UA (*) on this path | Public landing page only; review 利用規約 (UNVERIFIED). |
| 29 | Banking | JP | ゆうちょ銀行 Japan Post Bank | https://www.jp-bank.japanpost.jp/ | 200 | allowed for generic UA (*) on this path | Public landing page only; review 利用規約 (UNVERIFIED). |
| 30 | Banking | JP | みずほ銀行 Mizuho Bank | https://www.mizuhobank.co.jp/ | 403 | robots.txt blocked (HTTP 403, likely bot protection) -> UNVERIFIED; get permission | 403 to non-browser client (likely bot protection; not diagnosed further). Public landing page only; review 利用規約 (UNVERIFIED). |
| 31 | Banking | JP | 七十七銀行 77 Bank (Sendai) | https://www.77bank.co.jp/ | 200 | allowed for generic UA (*) on this path | Regional bank for Sendai/Miyagi. Public landing page only; review 利用規約 (UNVERIFIED). |
| 32 | Transit | US | MTA (New York) | https://www.mta.info/ | 200 | allowed for generic UA (*) on this path |  |
| 33 | Transit | US | WMATA (Washington DC) | https://www.wmata.com/ | 200 | allowed for generic UA (*) on this path; 1 named UA groups (e.g. googlebot) |  |
| 34 | Transit | US | Milwaukee County Transit System | https://www.ridemcts.com/ | 200 | no robots.txt (HTTP 404) -> allowed per RFC 9309 |  |
| 35 | Transit | JP | JR東日本 JR East | https://www.jreast.co.jp/ | 403 | robots.txt blocked (HTTP 403, likely bot protection) -> UNVERIFIED; get permission | 403 to non-browser client (likely bot protection; not diagnosed further). Review site policy (UNVERIFIED). |
| 36 | Transit | JP | 仙台市交通局 Sendai City Transportation Bureau | https://www.kotsu.city.sendai.jp/ | 200 | allowed for generic UA (*) on this path |  |
| 37 | Transit | JP | 東京メトロ Tokyo Metro | https://www.tokyometro.jp/ | 403 | robots.txt blocked (HTTP 403, likely bot protection) -> UNVERIFIED; get permission | 403 to non-browser client (likely bot protection; not diagnosed further). Review site policy (UNVERIFIED). |
| 38 | Disaster | US | Ready.gov (FEMA) | https://www.ready.gov/ | 403 | robots.txt blocked (HTTP 403, likely bot protection) -> UNVERIFIED; get permission | Akamai 403 to non-browser client (page and robots.txt). |
| 39 | Disaster | US | FEMA | https://www.fema.gov/ | 403 | robots.txt blocked (HTTP 403, likely bot protection) -> UNVERIFIED; get permission | Akamai 403 to non-browser client (page and robots.txt). |
| 40 | Disaster | US | National Weather Service | https://www.weather.gov/ | 200 | no robots.txt (HTTP 404) -> allowed per RFC 9309 |  |
| 41 | Disaster | JP | 気象庁 JMA | https://www.jma.go.jp/ | 200 (-> https://www.jma.go.jp/jma/index.html) | no robots.txt (HTTP 404) -> allowed per RFC 9309 | Redirects to /jma/index.html. Warning pages under /bosai/ are JS-rendered. |
| 42 | Disaster | JP | 内閣府 防災情報のページ | https://www.bousai.go.jp/ | 200 | no robots.txt (HTTP 404) -> allowed per RFC 9309 |  |
| 43 | Disaster | JP | 内閣府 避難情報に関するガイドライン | https://www.bousai.go.jp/oukyu/hinanjouhou/r3_hinanjouhou_guideline/ | 200 | no robots.txt (HTTP 404) -> allowed per RFC 9309 |  |
| 44 | Disaster | JP | ハザードマップポータル (国土地理院) | https://disaportal.gsi.go.jp/ | 200 | no robots.txt (HTTP 404) -> allowed per RFC 9309 |  |
| 45 | Disaster | JP | 仙台市 防災・災害対策 | https://www.city.sendai.jp/kurashi/anzen/saigaitaisaku/index.html | 200 | no robots.txt (HTTP 404) -> allowed per RFC 9309 |  |
| 46 | Disaster | JP | 仙台市 災害に備えて(情報入手) | https://www.city.sendai.jp/kurashi/anzen/saigaitaisaku/sonaete/haishin/index.html | 200 | no robots.txt (HTTP 404) -> allowed per RFC 9309 |  |
| 47 | Disaster | JP | 宮城県 防災推進課 | https://www.pref.miyagi.jp/soshiki/bousai/index.html | 200 | no robots.txt (HTTP 404) -> allowed per RFC 9309 |  |
| 48 | Disaster | JP | 宮城県 防災リンク集 | https://www.pref.miyagi.jp/soshiki/bousai/bousai_link.html | 200 | no robots.txt (HTTP 404) -> allowed per RFC 9309 |  |
| 49 | Disaster | JP | 国土交通省 川の防災情報 | https://www.river.go.jp/ | 200 | robots.txt returned HTML (soft-404) -> no rules; treat as allowed (RFC 9309) but confirm | robots.txt is an HTML soft-404. JS-heavy realtime app. |
| 50 | Disaster | JP | 消防庁 FDMA | https://www.fdma.go.jp/ | 200 | no robots.txt (HTTP 404) -> allowed per RFC 9309 |  |
| 51 | Postal/utility | JP | 日本郵便 Japan Post | https://www.post.japanpost.jp/ | 200 | allowed for generic UA (*) on this path |  |
| 52 | Postal/utility | US | USPS | https://www.usps.com/ | 200 | allowed for generic UA (*) on this path |  |

**Summary of the seed list**
- 52 URLs: US gov 7, JP gov 8, health 7, banking 9, transit 6, disaster 13, postal 2.
- **44** returned HTTP 200, directly or after a redirect.
- **7 returned 403** to an identified non-browser client: SSA, Mayo Clinic, Mizuho, JR East, Tokyo Metro, Ready.gov and FEMA. For SSA and FEMA the 403 came from Akamai. Bank of America's home page returned 200, but its robots.txt returned 403.
- 1 (マイナポータル) redirected to a queue page; see below.
- **マイナポータル** redirects to a queue page whose robots.txt disallows everything. Exclude it.
- **kennet.mhlw.go.jp** (successor to e-ヘルスネット) redirects HTTPS → **HTTP**.

Recommended policy for the index:
- Honour robots.txt and Crawl-delay (usa.gov: 10 s; digital.go.jp: 1 s).
- Use a descriptive UA with contact information.
- Audit only public, unauthenticated landing pages.
- Exclude or manually audit the 403 sites unless the operator grants permission.

---

## Sources (primary unless noted)

**W3C**
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- WCAG 2.2 Understanding: https://www.w3.org/WAI/WCAG22/Understanding/
- WCAG 3 history: https://www.w3.org/standards/history/wcag-3.0/
- WCAG 3 WD, 10 Sep 2026: https://www.w3.org/TR/2026/WD-wcag-3.0-20260910/
- Older users: https://www.w3.org/WAI/older-users/
- Developing websites for older people: https://www.w3.org/WAI/older-users/developing/
- JLREQ: https://www.w3.org/TR/jlreq/
- WCAG 2.2 as ISO: https://www.w3.org/WAI/news/2025-10-21/wcag22-iso
- WAI Japan policy page: https://www.w3.org/WAI/policies/japan/

**WAIC**
- https://waic.jp/news/20260608/
- https://waic.jp/translations/WCAG22/
- https://waic.jp/docs/jis2016/compliance-guidelines/202104/
- https://waic.jp/news/ciaj-column-13/

**Secondary JIS-revision sources**
- https://www.mitsue.co.jp/knowledge/blog/a11y/202511/13_1624.html
- https://allyera.cultive.co.jp/columns/jis-x8341-3-current/
- https://www.aao.ne.jp/column/2026/jisx12.html

**Japanese government**
- 総務省 guideline: https://www.soumu.go.jp/info-accessibility-portal/webaccessibility/guideline/
- デジタル庁 guidebook: https://www.digital.go.jp/resources/introduction-to-web-accessibility-guidebook
- DADS typography: https://design.digital.go.jp/dads/foundations/typography/
- 内閣府 障害者白書 R6: https://www8.cao.go.jp/shougai/whitepaper/r06hakusho/gaiyou/h01.html
- 内閣府 press release: https://www.cao.go.jp/press/new_wave/20240520.html

**Japanese standards (public excerpts)**
- JIS S 0032: https://kikakurui.com/s/S0032-2003-01.html
- JIS S 0033: https://kikakurui.com/s/S0033-2006-01.html
- AIST Synthesiology: https://www.aist.go.jp/pdf/aist_j/synthesiology/vol06_01/vol06_01_p34_p44.pdf

**NN/g**
- https://www.nngroup.com/articles/usability-seniors-improvements/
- https://www.nngroup.com/articles/usability-for-senior-citizens/
- https://www.nngroup.com/reports/senior-citizens-on-the-web/

**ACL tip sheet**
- https://acl.gov/sites/default/files/nutrition/BasicTipsOnWebDesignForAnOlderAdultAudience.pdf

**GOV.UK**
- https://design-system.service.gov.uk/styles/type-scale/

**Disaster information**
- 内閣府 guideline: https://www.bousai.go.jp/oukyu/hinanjouhou/r3_hinanjouhou_guideline/
- JMA press release: https://www.jma.go.jp/jma/press/2512/16a/20251216_taikeiseiri.html
- 高齢社会白書 H24: https://www8.cao.go.jp/kourei/whitepaper/w-2012/zenbun/s1_2_6_07.html
- 防災白書 H23: https://www.bousai.go.jp/kaigirep/hakusho/h23/bousai2011/html/honbun/1b_1h_1s_2.htm
- 防災白書 R3: https://www.bousai.go.jp/kaigirep/hakusho/r03/honbun/0b_2s_01_01.html

**Secondary**
- Adrian Roselli on WCAG 3 contrast: https://adrianroselli.com/2026/04/wcag3-contrast-as-of-april-2026.html

## Population statistics used in the README (fetched 2026-12-12)

- WHO fact sheet "Ageing and health" (page dated 1 October 2025): "By 2030, 1 in 6 people in the world will be aged 60 years or over." https://www.who.int/news-room/fact-sheets/detail/ageing-and-health **VERIFIED.**
- Statistics Bureau of Japan, 統計トピックス No.142 「統計からみた我が国の高齢者」 (2024): 65歳以上人口 3625万人, 総人口に占める割合 29.3%, 過去最高. https://www.stat.go.jp/data/topics/topi1420.html **VERIFIED (figure)**. The fetch was partly garbled, so the exact sentence was not quoted, and a newer edition may exist; re-check before launch.
