# Review: a skeptical Hacker News reader on "Show HN: age-anything"

Date: 2026-12-12. Reviewer role: a sharp, skeptical HN commenter who did not write the code, opening the repo for the first time.

**What I read:** README.md (and skimmed README.ja.md / README.zh.md), PROOF.md, SCIENCE.md, DECISIONS.md, STACK.md, LEARN.md, docs/agents.md, package.json, action.yml, skills/age-anything/SKILL.md, research/reviews/security.md, research/reviews/a11y-ux-ja.md, and the relevant source.

**What I ran:**

- example.com on desktop;
- the AgeBench clinic, broken and fixed, on phone;
- en.wikipedia.org/wiki/Presbyopia on phone;
- www.gov.uk on desktop;
- a GOV.UK 404 page;
- bad and missing inputs, `--help`, `rules` and `compare`;
- four local edge-case pages (blank, canvas text, visually-hidden text, and the clinic with `--glasses none`);
- a check of how sensitive the results are to age, glasses and light.

That makes three public page loads beyond the two you asked for.

**Code under test:** the working tree changed while I was testing, because other work was being committed in parallel. To keep runs stable, the edge-case and sensitivity runs used a clean snapshot of **HEAD `a8a3a6e`** (`git archive` into the scratchpad). The first five runs used the live tree between `f1469b4` and `a8a3a6e`. Line numbers below refer to `HEAD` (`a8a3a6e`) unless stated. The README Privacy section was being rewritten while I worked; see comment 14.

**Outputs:** everything is in `/tmp/claude-0/s/642648956918/scratchpad/hn/`: `ex/`, `clinic/`, `clinic-fixed/`, `wiki/`, `govuk/`, `404/`, `p-blank/`, `p-canvas/`, `p-hidden/`, `sens-*/` and `pages/` (the local test pages).

---

## Overall verdict (one paragraph, as an HN reader would form it)

The docs are unusually honest. PROOF.md, the assumptions register and "Things we must never say" will earn real respect. But the README headline promises more than the tool delivers, and the tool can be embarrassed in about five minutes:

- A blank page gets **100/100 "Age-Ready"** and a green badge.
- Turning off the 80-year-old's glasses on a phone produces an image that is pure mush, yet the score stays **100/100**.
- **GOV.UK**, the reference example of accessible public-sector design, gets **69 "Needs work"**, mostly from visually-hidden text and a 1 px skip link.
- An **85-year-old's page scores better than a 65-year-old's**.

Any one of these, posted as a reply with a screenshot, becomes the top comment. Comments that are fair but survivable cover prior art (Stark already ships "Yellowing" and "Loss of Contrast"), "why not Lighthouse", and AI authorship (14 commits by Claude in 66 minutes, while the README says "we fetched and checked" every paper). On top of those comes the ethics of "let your AI *be* the 80-year-old".

---

## The likely top 15 comments

### 1. "The score doesn't look at the image it shows you"

> I took the clinic's *fixed* page and ran it with `--device phone --glasses none`. The "Age 80" image is unreadable soup: every word is a grey smear (blur disk 24 arcmin, per the report). Score: **100/100 Age-Ready, vision 100.** Then I fed it an empty `<body>`: **100/100 Age-Ready**, with a green badge to put in my README. And twenty lines of 9 px light-grey text drawn in a `<canvas>` get **vision 100**. So the "science" makes the pretty picture, and the number comes from a DOM linter.

**Fair? Yes.** This is the single most damaging thing I found.

**Evidence:**

- `--glasses none`, phone, fixed.html: `100/100 Age-Ready vision 100 …`. `report.json` simulation block: `defocus 2.63 D → blur disk 24.1 arcmin`. Image: `sens-phone-none/img/compare-age-80.png`, where every line of text is unreadable.
- Why it happens:
  - `src/audit/legibility.ts:58` takes the critical print size from age alone (`criticalPrintSizeLogMAR(ctx.age)`), and `src/audit/rules/vision.ts:117` does the same.
  - `legibility.ts:91` divides by a black-text yardstick simulated with the *same* blur, so any blur shared by every element cancels out. DECISIONS.md D-7 describes this as a feature ("cancels shared blur").
  - The effect: `--glasses` and most of the optics cannot change a finding.
- Blank page (`pages/blank.html`): `100/100 Age-Ready`, `badge.json` `"message":"Age-Ready 100","color":"1a6b32"`, and `notTested: ["vision","motor","cognition","hearing"]`. In `src/audit/score.ts:82`, `overall: weight > 0 ? … : 100`.
- Canvas page (`pages/canvas.html`): `vision 100`, because text rules read DOM text only. The only findings are two `div` click targets.

**Fix:**

- **Code:**
  - If every domain is `notTested`, print "Nothing to check on this page (no text, controls or media found)", exit non-zero under `--fail-under`, and write **no badge**. Never show the word "Age-Ready" for an empty page.
  - Make legibility depend on the correction. Compute the yardstick once with the young-adult reference (or for "habitual near correction at 40 cm", which is how MNREAD norms were measured), not with the same defocus as the page. Alternatively, add a separate `uncorrected-defocus` finding whenever simulated defocus exceeds about 0.5 D.
  - Add a test: `--glasses none` on a phone must flag body text.
  - Warn when the page has a large `<canvas>` or image area with no DOM text: "text drawn in canvas or images was not checked".
- **PROOF.md:** add B11, "Findings respond to the simulated optics (glasses, light)", currently ❌. Add B12, "A page with nothing to check is never called Age-Ready".

### 2. "Ran it on GOV.UK. It says Needs work."

> GOV.UK is the canonical example of accessible government design: it's WCAG 2.2 AA, it's usability-tested with older users, and it has its own design system people copy. age-anything says **69/100, Needs work**. The "serious" finding is the *skip link*, which it measured at **1×1 px** because it is visually hidden until focused. The contrast failure is "Search GOV.UK" at **x = −1783 px**: an off-screen, screen-reader-only span. The GOV.UK crown and wordmark logo is flagged as an "icon with no visible word". This is a linter that doesn't understand `.visually-hidden`.

**Fair? Yes** for these false positives. "70 click targets under 24 px" on desktop is partly fair: some are card headings with generous spacing, which WCAG 2.5.8's spacing exception allows.

**Evidence:**

- `govuk/report.json`:
  - `target-miss-rate-serious`, selector `a.gem-c-skip-link.govuk-skip-link`, `rect {x:0,y:325,w:1,h:1}`;
  - `contrast-minimum-moderate`, "Search GOV.UK", `rect.x: -1783.28`;
  - `text-legibility-loss` includes `span.govuk-visually-hidden`;
  - `icon-only-controls` flags `a#logo`.
- Reproduced locally with `pages/hidden.html`: a `clip:rect(0 0 0 0)` label and a `left:-9999px` span are flagged **serious** for contrast and faintness (`p-hidden/report.json`). That costs 16 points (84/100) on a page of 18 px black text.
- `src/capture/inpage.ts:120-122` relies on `checkVisibility({opacityProperty, visibilityProperty})`. That does not catch clipping, off-screen positioning or 1×1 sr-only boxes.

**Fix:**

- **Code:** treat as not visible any element that is:
  - fully outside the document's scrollable area;
  - clipped to nothing (`clip`/`clip-path` that leaves zero area, or `overflow:hidden` with a box ≤ 1×1);
  - an ancestor of those.

  Exempt skip links from target-size checks, as WCAG 2.5.8 does for user-agent and essential cases. Treat a logo `<a>` whose image has text alt equal to a visible wordmark as labelled, or downgrade it to minor with low confidence.
- **Add a "known-good sites" regression test:** a recorded HTML snapshot of 2–3 well-maintained pages (GOV.UK, a GOV.UK Design System example) with a ceiling on serious findings.
- **PROOF.md:** add B13, "False-positive rate on well-maintained public pages", ⏳, citing this run.

### 3. "Your score says the 85-year-old has an easier time than the 65-year-old"

> `--age 65,85` on the clinic page: **65 → 35/100, 85 → 36/100.** At 85, more targets fall into the "critical" bucket, which counts once with a log2 discount. At 65, the same targets are split into "critical 9" and "serious 3", which costs more. The weights (.35/.30/.25/.10), K = 25, the 10/5/2/0.5 severity weights and the per-rule "confidence" numbers are all made up. To their credit they say so. The vision domain barely moves between 65 and 85 (30.5 vs 29.6), so what is the age simulation buying the score at all?

**Fair? Yes.** It is non-monotonic, and the docs admit the score is arbitrary.

**Evidence:**

- `sens-ages/report.json`:
  - age 65 motor 5.7: critical ×9, serious ×3, crowding serious ×9, moderate ×3;
  - age 85 motor 8.0: critical ×12, crowding serious ×9, moderate ×3.
- `src/audit/score.ts:42` uses `(1 + log2(count))` *per finding bucket*.
- The comment at `score.ts:3` says "hard to game", and `:26-27` says "adding a finding never raises the score". True as stated, but making an existing problem *worse* can raise it.
- SCIENCE.md §6 and DECISIONS.md D-10 admit "design choices, not science".
- The confidence values are hand-picked per rule (0.35–0.98).

**Fix:**

- **Code:** compute the penalty per instance, weighted by its continuous badness (miss-rate, margin), with one diminishing-returns term per rule rather than per severity bucket. Add property tests (fast-check is already a dependency):
  - (a) raising age never raises the score on a fixed page;
  - (b) worsening any measurement never raises the score.
- **README:** next to the score, say in one line: "The score is a prioritisation aid with hand-chosen weights, not a measurement (DECISIONS D-10)". HN will respect that more than discovering it.
- **PROOF.md:** add B14, "Score is monotonic in age and severity", ❌ until the test exists.

### 4. "Why not just run Lighthouse / axe?"

> README says: "Accessibility checkers catch missing alt text, but not the fact that your grey 13 px text simply disappears." axe's `color-contrast` rule has flagged grey text since forever, and axe has had a `target-size` rule for WCAG 2.5.8 for a while. On your own hero example, finding #3 is literally "fails WCAG contrast", and "pinch-zoom disabled", "no label", "no captions" and "24 px targets" are all stock axe and Lighthouse audits. What's the delta, in numbers?

**Fair? Partly.**

- The README sentence is a strawman. Grey text below 4.5:1 *is* caught by axe and Lighthouse.
- But age-anything does add things axe doesn't: age-specific legibility above 4.5:1, a touch miss-rate model, crowding, kanji density, jargon and moving content.
- The repo even ran Lighthouse once (research/stack.md:327, score 0.56 on the clinic) but publishes no comparison. PROOF C1 rightly says "make no claim".

**Evidence:**

- README.md:42 (strawman) and README.md:31-36 (the hero's top findings include WCAG contrast and zoom).
- PROOF.md C1 is ⏳.
- PLAN.md:89 promised an axe/Lighthouse baseline on AgeBench.

**Fix:**

- **README:** replace line 42 with something true and specific, for example: "axe and Lighthouse check WCAG minimums. They pass grey 15 px text at 4.6:1 and 30 px tap targets, which an 80-year-old on a phone misses about one tap in six. age-anything models the person, not the rule."
- Add a small table: "AgeBench clinic: axe-core 4.14 finds X of 15 planted problems; age-anything finds 15", with the command to reproduce it.
- **PROOF.md:** add C4, "Findings beyond axe-core on AgeBench", ✅ once measured.

### 5. Vision-scientist comment: "The picture is only valid at the right size, and it contradicts your own claim"

> I work on image-quality metrics. The pipeline is serious work: Peli band-limited contrast, CIE 146 glare, Pokorny lens density, a Mantiuk-style neural loss, and a von Kries step so white stays white. Kudos. Two problems, though.
>
> (1) A simulated image is only "what they see" when *you* view it at the same visual angle and luminance. Your HTML report shows a 390 px phone render at about 600 px wide on a 60 cm monitor. That is a bigger angle than the phone at 32 cm, so the viewer's own CSF sees different bands. Nothing tells the viewer how to look at it.
>
> (2) The README says "older eyes keep high-contrast text but lose faint text". Yet in your own hero image, the black bold "Book an appointment" goes from sRGB 34 to about 92, and black body text on example.com goes from 0 to about 125. That is a veil plus defocus, which may be physically right, but it is exactly the "washed-out" look D-5 says you avoid.

**Fair? Partly.**

- The pipeline is credible, and the authors know this literature: SCIENCE.md cites Mantiuk & Ramponi and the Peli lab.
- Point (1) is a real gap. Nothing in README, SCIENCE.md or `src/report/html.ts` describes viewing conditions.
- Point (2) is a messaging problem rather than a bug. Straylight from a mostly-white screen legitimately lifts blacks, but the README sentence oversells contrast constancy.
- PROOF A9 ("perceptually faithful") is honestly 🟡, with no observer study yet.

**Evidence:**

- Pixel measurements:
  - `clinic/img/you.png` vs `age-80.png`: the h1 row's darkest pixel goes 34 → 92, and the video black goes 27 → 55.
  - `ex/img/you.png` vs `age-80.png`: the black text row goes 0 → 120–135.
- README.md:44.
- DECISIONS.md D-5.
- PROOF.md A9.

**Fix:**

- **Report:** under every before/after image, add "Shown larger than life. For the intended view, open `img/age-80.png` at 100 % and hold your screen at about N cm", computed from the device profile. Optionally add a "true size" toggle that sets CSS width to the physical size, using the mm-per-px value from the profile.
- **README.md:44:** say "loses faint and fine detail first, while bold dark text stays readable (though greyer, because of glare)".
- **PROOF.md:** add A11, "Output images are calibrated for a stated viewing condition", ⏳.

### 6. "Science-washing: 'every parameter comes from a published study that we fetched and checked'"

> README: "Every parameter comes from a published study that we fetched and checked." SCIENCE.md's own register lists **12 ASSUMPTIONs**: glasses power, depth of focus, adapting luminance, iris pigment, device distances, touch beyond 70, working-memory bands, slowing at 85, legibility cut-points, score weights, skim rate and lux values. The neural-loss β is **re-fitted to 0.0034, 1.7× the published 0.00195**. The SCIENCE.md legend says a `metadata` source "is **never** the source of a number", and then Hofstetter (status `metadata`) supplies the accommodation formula. Hollinworth & Hwang's "year and venue not verified". package.json says "Science-grounded". The docs are honest; the README headline isn't.

**Fair? Partly.** Everything is disclosed deep in the docs, which is commendable. But the README's top-level sentence is false as written, and the internal contradiction about the Hofstetter source is the kind of thing someone screenshots.

**Evidence:**

- README.md:48.
- SCIENCE.md:18 ("never the source of a number") vs SCIENCE.md:73 ("Its status is `metadata` … formula read in a secondary source").
- SCIENCE.md:85-90 (β refit) and §9 (A1–A12).
- SCIENCE.md:131 (Hollinworth).
- package.json:4 "Science-grounded".
- .claude-plugin/plugin.json:5 and SKILL.md:3 "Science-based".
- `src/science/citations.ts` verification counts: 21 fulltext, 10 abstract, 3 metadata, 5 standard.

**Fix:**

- **README.md:48:** "Each model is built from published measurements (21 sources read in full text, 10 from abstracts or secondary sources). Where no data exists we made a labelled assumption: there are 12, listed in SCIENCE.md §9. One parameter (β) was re-fitted, with a held-out check."
- Fix the Hofstetter row. Either upgrade it to `abstract` with the secondary source named (which the legend allows), or change the legend.
- Change "Science-grounded" in package.json and plugin.json to "Research-based" or "Model-based" until PROOF A9 is ✅.

### 7. "Who is 'we'? The whole repo was written by an AI in about an hour"

> `git log`: 14 commits, every one authored by `Claude <noreply@anthropic.com>`, from 19:30 to 20:36 on the same day. Every doc is dated 2026-12-12, including "we fetched and checked" every paper, the "independent reviews", the security review and the 30 interview questions in LEARN.md. I don't mind AI-built tools. I do mind "we read the number ourselves in the fetched full text" when "we" is an LLM that can misread a table, with no human sign-off recorded.

**Fair? Yes**, on disclosure. The work may be fine, but HN will check `git log` within minutes, and undisclosed AI authorship of the science claims is what turns curiosity into hostility.

**Evidence:**

- `git log --format='%an %ad'`: all 14 commits are by Claude, the first at 2026-12-12 19:30:47 and the last at 20:36:13.
- SCIENCE.md:16 ("We read the number ourselves").
- REVIEWS.md: the "independent" reviewers are also agents.
- README.md:134 still has `<!-- PLACEHOLDER: … in Tate's own words … -->`.

**Fix:**

- **README:** add a short "How this was built" section. "Built by Tate Lyman with Claude Code. The literature values were extracted by an AI agent and cross-checked by tests that reproduce published results (SCIENCE.md); human expert review is pending (REVIEWS.md)." Fill the placeholder with Tate's real motivation.
- **SCIENCE.md:** add a "checked by" column (agent / human), and get at least the five headline numbers human-verified before launch.
- **REVIEWS.md:** say who or what did each review.

### 8. Ethics: "'Let your AI be the 80-year-old' is a costume"

> My dad is 82, uses an iPad all day, and remembers far more than three things. "It can hold only about three things in mind", "if the person would give up or get confused, record that and stop", and "Most apps are built and tested by people in their twenties … with perfect hands". This is an LLM doing an old-person voice, and the README frames it as empathy. Disability-simulation research (Nario-Redmond et al. 2017, "Crip for a day") found simulations raise discomfort and pity, not better attitudes. Why not recruit older testers?

**Fair? Partly.**

- The mechanics are not role-play. Agent observations are garbled by the legibility model, taps are scattered by a fitted model, and memory is a fixed slot count (D-15). The README tells people to test with older adults, and the research kit has a consent form and protocol.
- But the framing ("*be* the 80-year-old"), the cognitive bands (SCIENCE §9 A7: "age bands are an ASSUMPTION") and SKILL.md's "give up or get confused" invite stereotyped LLM behaviour.
- "Typical healthy" is also an average that many 80-year-olds beat.

**Evidence:**

- README.md:79 (heading), README.md:86 ("about three things"), README.md:42 ("people in their twenties … perfect hands").
- SKILL.md:50-51 ("Do not 'push through' … If the person would give up or get confused, record that and stop").
- SCIENCE.md §9 A7.
- The prompt in README.md:94 says "Act as an 80-year-old".

**Fix:**

- Rename the section "Agent mode: test under an 80-year-old's measured limits". Make the prompt "Use the age-anything tools to book an appointment within the simulated limits", not "Act as an 80-year-old".
- In SKILL.md, add: "Do not role-play personality, confusion, or attitudes to technology. Only the tool's constraints represent age. Stop only when the constraints make the task fail (time budget, repeated misses, unreadable required text)."
- Replace "can hold only about three things in mind" with "has a small, configurable working-memory budget (an assumption, SCIENCE.md §9)".
- Add a README sentence that cites Nario-Redmond 2017 and says the output is evidence for *designers*, not an empathy exercise, and that real older testers come first.
- Drop "perfect hands" and "people in their twenties".

### 9. "Prior art? Chrome DevTools, Stark, NoCoffee, Cambridge…"

> Chrome DevTools has emulated "Blurred vision" and "Reduced contrast" for years, and Puppeteer exposes it programmatically. Stark's vision simulator added "Yellowing", "Loss of Contrast", "Bright Light" and "Ghosting" in 2023. NoCoffee has been around since about 2012. Cambridge's Inclusive Design Toolkit has had an impairment simulator and simulation glasses for a decade, and Funkify does motor and cognitive personas. Mantiuk's HDR-VDP has an age-dependent visibility model. The README says "the usual fix is a blur filter" as if nobody has tried this before.

**Fair? Yes.** The repo *knows* the prior art: research/motor-cognition-hearing.md:707+ has a "PRIOR ART" section covering the Cambridge tools, and SCIENCE.md uses Mantiuk & Ramponi. But the README neither names it nor says what is different. DECISIONS D-4 says "a yellow tint is what most simulators show, and it is wrong", which is a good, specific differentiator against Stark's "Yellowing" that is being wasted.

**Evidence:**

- `grep -i "stark|nocoffee|devtools|funkify|silktide" README.md SCIENCE.md DECISIONS.md` returns nothing.
- research/motor-cognition-hearing.md:731-744.
- Prior-art sources:
  - [Chrome DevTools: emulate vision deficiencies](https://developer.chrome.com/docs/devtools/rendering/apply-effects)
  - [Stark: more vision simulator scenarios](https://getstark.co/blog/introducing-more-vision-simulator-scenarios)
  - [NoCoffee](https://addons.mozilla.org/en-US/firefox/addon/nocoffee/)
  - [Cambridge: simulation tools](https://www.eng.cam.ac.uk/node/159)
  - [Mantiuk et al., age-dependent prediction of visible differences](https://www.cl.cam.ac.uk/~rkm38/pdfs/mantiuk2017age_vdp.pdf)
  - [Peli lab: simulating normal and low vision](https://pelilab.partners.org/projects/SimulatingNormalandLowVision.pdf)

**Fix:**

- **README:** add a short "How is this different from…" section with three or four rows:
  - DevTools, Stark and NoCoffee are fixed filters with no age, distance or device model, and give no findings. Some show a yellow tint, which DECISIONS D-4 explains is wrong after adaptation.
  - The Cambridge simulator and glasses are general acuity blur for humans, not CI.
  - HDR-VDP-age predicts visibility; age-anything adds touch, cognition and fixes.
  - axe and Lighthouse cover WCAG minimums (see comment 4).
- Link the PRIOR ART section from SCIENCE.md.

### 10. "'Experience any app' = 'experience any web page in headless Chromium'"

> Title says "any app". It's web pages only: no iOS or Android native, no desktop apps. Canvas-rendered UIs (Flutter web, Figma, Google Docs' canvas renderer) are invisible to the text rules. The screenshot mode is "vision only". Also, which Chrome am I simulating? Fonts, hinting and the default font size differ from what Grandma's iPhone Safari renders.

**Fair? Yes**, for the wording. The scope itself is a reasonable v0.1.

**Evidence:**

- README.md:5 and package.json:4 ("any app").
- `--help`: input is `url | localhost:port | file.html | screenshot.png`.
- README.md:72 ("just a picture? vision only").
- The canvas test (comment 1).
- `src/capture/browser.ts:106` launches Chromium with `--font-render-hinting=none`. The phone profile is Chromium with an Android UA, not WebKit.

**Fix:** change the tagline to "Experience any web page as an 80-year-old" (or "any web app"), and add one line under it: "Web pages via headless Chromium today. Native apps: send a screenshot (vision only)." List canvas and WebKit as known gaps in PROOF.md.

### 11. "Show HN for something I can't `npx`"

> The first code block is `npx age-anything …`, and the note under the hero says it's not on npm yet. The CI snippet's tag is literally `# PLACEHOLDER tag: not released yet`. The README source has `<!-- PLACEHOLDER: … in Tate's own words -->`. Node ≥ 22.19 is required, and there's a ~100 MB browser download the README doesn't mention (only PROOF B1 does). The Claude Code plugin install is "untested until the repo is public".

**Fair? Yes.** For a Show HN this is a launch blocker: people copy the first command.

**Evidence:**

- README.md:16, :19, :101 and :134.
- action.yml `version: latest` (it needs npm).
- package.json `engines` `>=22.19.0`.
- PROOF.md B1 and B10.
- STACK.md agent-host table ("untested until the repo is public").

**Fix:**

- Publish 0.1.0 to npm *before* posting, and remove the pre-release note and both PLACEHOLDERs. If that is impossible, make the first code block `git clone … && npm ci && node src/cli.ts https://example.com`.
- Add a "Requirements" line: "Node 22.19+. Uses your installed Chrome or Edge; otherwise downloads a 100 MB headless Chromium once."
- Tag v0 and run the Action once for real (PROOF B10).

### 12. "Wikipedia: Pointing 2/100 because of footnotes"

> Ran it on a Wikipedia article on a phone: **51/100, Pointing 2/100**. "Critical: 49 controls are missed on 83 %+ of taps — '[1]'". These are citation superscripts that nobody over 30 taps on purpose either. It also says the **Wikipedia wordmark** is "an icon with no visible word", and that "cookies" is jargon (on every legally required cookie banner, so every EU site gets docked). Any "Ready" number that's dominated by footnotes isn't measuring readiness.

**Fair? Partly.**

- Footnote markers really are hard targets, and an older user who taps one by mistake does get thrown to the references.
- But calling them critical and scoring Pointing 2/100 overstates their importance for the task. WCAG 2.5.8 exempts inline targets for exactly this reason.
- The wordmark flag is a false positive.
- The "cookies" flag is noise.
- The "38 % of older adults guess an unlabelled icon" figure is applied to a magnifying-glass search icon and to logos, which is not what Leung 2011 tested.

**Evidence:**

- `wiki/report.json`:
  - `target-miss-rate-critical` ×25 instances, almost all `[n]`;
  - `icon-only-controls-moderate`: "[Wikipedia]", "[Charity Navigator …]", "[Powered by MediaWiki]";
  - `line-height-tight-moderate` on "| | |" (separator pipes);
  - `icon-only-controls-serious` on the infobox `a.mw-file-description`, probably a lazy-loaded image without alt at capture time.
- `govuk/report.json` `interface-jargon` "Cookies on GOV.UK".
- `src/audit/rules/cognition.ts:23` (the Leung text).

**Fix:**

- Detect inline-in-sentence targets (an inline element inside a text block with surrounding text) and cap them at **moderate**, reported as a separate finding: "Footnote and inline links are hard to tap; consider a larger hit area".
- Skip `icon-only-controls` when the image's alt text is the brand or site name, or when the element is a logo in a header landmark.
- Don't flag "cookie(s)" inside cookie-consent banners. Detect them by role="dialog"/region with "cookie" in its accessible name, or by known CMP selectors.
- Phrase the Leung figure as "In one study of mobile-app icons (Leung et al. 2011), …", not as a universal 38 %. Check the paper's icon set and sample size, and quote them.

### 13. Japanese reader: "'Japan first', but the Chinese text gets Japanese advice, and the WCAG clause is wrong"

> On example.com it flagged the **Chinese** paragraph as "Japanese/Chinese text is too small" with the fix "Use at least 16 px for **Japanese** body text". It maps this to **WCAG 1.4.4 Resize Text**, which is about 200 % zoom, not a minimum font size. WCAG has no minimum size. The source is the Digital Agency design system, so say that. The Chinese README is half the length of the others, and the native-speaker review is "in progress".

**Fair? Yes.**

**Evidence:**

- `ex/report.json`: `cjk-text-size-minor` on `p:nth-of-type(3)`, excerpt "该域名仅用于文档示例…", fix "…Japanese body text…", standards `[WCAG 2.2 1.4.4 Resize Text, JIS X 8341-3 1.4.4]`.
- The same mapping appears in `clinic/report.json`.
- README.zh.md is 81 lines vs 134 for README.md.
- REVIEWS.md ("Native Japanese reader: not started").

**Fix:**

- **Code:** branch the fix text on the detected script (`lang` attribute, or Han without kana → "Chinese").
- Remove the 1.4.4 mapping from `cjk-text-size`. Cite `digitalAgencyDS` only, marked "guideline, not a WCAG requirement". Do the same audit for `line-height-tight`: 1.4.8 is AAA and is about user-adjustable spacing.
- **README:** either bring README.zh.md to parity or label it "summary".

### 14. Security and privacy: "Runs Chromium with `--no-sandbox` on arbitrary pages, and the MCP server opens `file://`"

> Playwright adds `--no-sandbox` unless you opt in. Pointing an unsandboxed browser at arbitrary URLs, and letting an LLM choose those URLs over MCP, is a bad combination. Also, "Nothing is uploaded" in the README: the target page's own Google Analytics, Hotjar and so on run inside your headless browser and see a visit with a UA saying "age-anything". Whatever is on your localhost dev page goes into screenshots that agent mode ships to your model provider.

**Fair? Partly; it is already being fixed.**

- research/reviews/security.md (findings 1, 2 and 8) confirms the sandbox and `file://` / SSRF issues.
- The working tree adds `src/capture/urlpolicy.ts`, and the README Privacy section has just been rewritten to mention the browser download, the Action's uploads and agent mode sending screenshots to the model provider.
- Still missing from the README: third-party scripts on the audited page run and phone home, and the UA identifies the tool.

**Evidence:**

- research/reviews/security.md §1 and §2.
- `src/capture/browser.ts:106` (no `chromiumSandbox: true`).
- README.md Privacy section (HEAD:126 vs the working-tree rewrite).
- `src/capture/capture.ts:16` (the UA suffix).
- My route-blocking check of the HTML report found **no** external requests (good: the report itself is clean).

**Fix:**

- Land the security review's items 1 and 2 before launch (sandbox on, URL policy).
- Add a privacy sentence: "The pages you audit run their own scripts, including analytics, exactly as in a normal browser. Use `--block-third-party` to stop that." Implementing that flag is cheap with `context.route`.
- **PROOF B7:** turn the ⏳ "automated test that blocks all other hosts" into a test.

### 15. Supportive but critical: "Love PROOF.md, but AgeBench is grading your own homework"

> Honestly the best-documented Show HN I've seen: a claims ledger, an assumptions register, "things we must never say". But B4, "finds planted problems ✅", is one page the authors wrote, with a "fixed" version they also wrote, which scores exactly 100. Of course it does. The hero GIF is the same page. Show me a page you *didn't* write, and show me where you were wrong.

**Fair? Yes.** PROOF.md is candid ("One case, designed by us"), but the README hero and the 36 → 100 story rest entirely on it.

**Evidence:**

- PROOF.md B4.
- `bench/agebench/cases/clinic/{broken,fixed}.html` (53 and 41 lines).
- `compare` output: "36 → 100 (+64), Fixed (46)".
- README.md:9-11 hero.

**Fix:**

- Put one real-site before/after in the README, with permission, or use an open-source app such as a demo from a public design system, alongside the clinic.
- Add a "Where it's wrong" section to PROOF.md listing the false positives from comments 2 and 12 and the false negatives from comment 1. Nothing defuses HN like a "known wrong" list.
- Invite AgeBench cases from outside (CONTRIBUTING plus a case template).

---

## Honourable mentions: small things commenters will pick at

| Issue | Evidence | Fix |
|---|---|---|
| A **404 page is scored and exits 0** ("Mostly ready 82"), so a CI gate passes when the dev server serves an error page | `404/` run: `· Warning: HTTP 404` but `EXIT=0`. The warning is **not** in `report.json` `warnings` | Exit 3 on HTTP ≥ 400 unless `--allow-http-error`. Copy the warning into `report.json` and `summary.md` |
| A hearing domain that was **not tested** still shows as "hearing 100" in the terminal and summary.md | example.com: `notTested:["hearing"]`, terminal `hearing 100`, `src/report/write.ts:153` | Print "hearing: not checked" (the HTML already does this after 3e7f34e) |
| A bad host prints a raw Playwright call log with ANSI escapes | `not-a-real-host.invalid` → `page.goto: net::ERR_TUNNEL_CONNECTION_FAILED … Call log: ^[[2m` | Catch it and print "Couldn't load <url>: <reason>. Is the server running?" |
| A missing local file says "Can't tell what './nope.html' is" | `node src/cli.ts ./nope.html` | Check `existsSync` first and say "File not found" |
| `compare` happily diffs two different sites or devices | `compare ex/report.json clinic/report.json` → "99 → 36 … Fixed (1)" | Warn when url, device or age differ |
| "Composing media" is printed with `--no-media` | `404/` run output | Suppress the message |
| SARIF `helpUri` points to `docs/rules.md`, which doesn't exist | `src/report/sarif.ts:40` | Point it to `skills/age-anything/references/rules.md` or generate `docs/rules.md` |
| Grammar: "A 80-year-old", "1 issues" | `clinic/report.json` description, HTML report bar | Use "an" before 8/11/18/80–89, and plural rules |
| The README hero GIF **loops forever** (loop = 0, 8 frames), which your own `auto-moving-content` rule would flag | `docs/img/hero-clinic-age80.gif` | Use a static PNG with a link to the MP4, or a `<picture>` that honours `prefers-reduced-motion` |
| "Phone at arm's length" (README:42) vs the 32 cm phone default | README.md:42, SCIENCE.md §0 | Say "held at reading distance" |
| `--light` values are `office/daylight/sunlight`, while SCIENCE.md says office/shade/sun | `--help` vs SCIENCE.md:47 | Use the same names everywhere |
| The fix text "at least 52×52 CSS px" exceeds every design system (44 pt / 48 dp) with no explanation | `clinic` `target-miss-rate` fix | Add "(model: 5 % miss at age 80; Apple 44 pt and Material 48 dp give about 8–10 %)" |

---

## Fix before launch (prioritised)

**P0: will become the top comment if not fixed**

1. **The empty page gets Age-Ready 100.** Treat "nothing tested" as its own state: no badge, no tier word, and non-zero under `--fail-under`. (Comment 1)
2. **The score ignores the simulated optics.** `--glasses none` must change findings. Anchor the legibility yardstick to the reference viewing condition, not the simulated one, or add an uncorrected-defocus finding, with a regression test. (Comment 1)
3. **Visually-hidden and off-screen false positives** (sr-only, `clip`, negative offsets, 1×1 skip links), plus logo wordmarks. Add a GOV.UK snapshot regression test. (Comment 2)
4. **The score is non-monotonic in age.** Apply the penalty per instance, add the property tests, and note in the README that it is a hand-weighted prioritisation aid. (Comment 3)
5. **README truthfulness pass:**
   - README:48 "every parameter… published": say 21 full-text sources, 12 assumptions and one refit.
   - README:42 Lighthouse strawman and "arm's length".
   - README:5 "any app" → "any web page".
   - package.json and plugin.json "Science-grounded/-based".
   - The SCIENCE.md:18 vs :73 contradiction.

   (Comments 4, 6, 10)
6. **Disclose AI authorship** and fill the README:134 placeholder with the author's own words. Record which citations a human has checked. (Comment 7)
7. **Make the first command work:** publish to npm (or lead with `git clone`), remove the PLACEHOLDERs, state Node 22.19+ and the 100 MB download. (Comment 11)
8. **A 404 or HTTP error must not pass CI.** (Honourable mentions)

**P1: expected, survivable, better pre-empted**

9. Add a "How is this different from DevTools / Stark / NoCoffee / Cambridge / HDR-VDP / axe" section, plus one measured axe-vs-age-anything number on AgeBench. (Comments 4, 9)
10. Reframe agent mode: constraints, not role-play. Fix the SKILL.md wording, drop "perfect hands" and "people in their twenties", and cite the disability-simulation critique. (Comment 8)
11. Inline and footnote targets capped at moderate; no cookie-banner jargon flags; scope the Leung 38 % claim. (Comment 12)
12. CJK: script-aware fix text; drop the WCAG 1.4.4 mapping (and review 1.4.8); bring README.zh.md to parity. (Comment 13)
13. Land security review items 1 and 2 (sandbox, URL policy). Add the third-party-script note and a `--block-third-party` flag. (Comment 14)
14. Add a viewing-condition caption or "true size" toggle on the report images, and soften the "keeps high-contrast text" line. (Comment 5)
15. Add a real-site before/after and a "Where it's wrong" section to PROOF.md. (Comment 15)

**P2: polish**

16. The remaining honourable mentions: CLI error messages, `compare` mismatch warning, "not checked" in terminal and summary, SARIF helpUri, grammar, `--light` naming, static hero image.

### New PROOF.md rows this review suggests

| # | Claim | Status today | Evidence from this review |
|---|---|---|---|
| A11 | Output images are valid for a stated viewing condition | ⏳ | No viewing instructions in the report (comment 5) |
| B11 | Findings respond to the simulated optics (`--glasses`, `--light`) | ❌ | `--glasses none` on the phone scores 100; office vs sunlight on fixed.html are both 100 (`sens-*` runs) |
| B12 | A page with nothing to check is never "Age-Ready" | ❌ | `p-blank/` gives Age-Ready 100 |
| B13 | False-positive rate on well-maintained public pages | ⏳ | GOV.UK 69 "Needs work"; 3 of its 7 findings are FPs (skip link, off-screen text, logo) |
| B14 | Score is monotonic in age and severity | ❌ | Clinic: 65 → 35, 85 → 36 |
| C4 | Findings beyond axe-core on AgeBench | ⏳ | Not measured; research/stack.md shows Lighthouse was run once, but the result was not published |
