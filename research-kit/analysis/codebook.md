# Codebook: turning observer notes into observed problems

Code each session **before** looking at any predictor output (protocol §6). A second coder codes 25 % of sessions independently, and we report Cohen's κ for agreement.

## What counts as an observed problem

A problem is recorded when the participant does at least one of these:

- **says** something is hard to see, read, tap, find or understand ("I can't read that", "what does this mean?", "where is…");
- **mis-taps or misclicks**: touches or clicks something other than what they said they wanted, or touches the right thing but nothing happens;
- **hesitates on an element**: pauses for 5 s or more with their attention on it (visible scanning, or saying so), then misreads it, skips it or asks for help;
- **gets it wrong**: acts on a misreading (types in the wrong field, picks the wrong day).

These are **not** problems: page-load delays, the participant's own unfamiliar device, and the observer's instructions being unclear. Note those separately.

## Fields

| Field | Rule |
|---|---|
| `participant` | Participant code (P07) |
| `page` | Page ID as in `relevant.csv` (e.g. `clinic-broken`, `clinic-fixed`, `real-1`) |
| `element` | Stable element key, from the page's element list (`relevant.csv`). For AgeBench pages, element keys are the `id`s or the listed CSS selectors. For real pages, the coder keeps a screenshot with numbered elements. |
| `type` | One per row: `vision` (couldn't see or read), `motor` (couldn't hit or operate), `understanding` (didn't know what it meant or what to do), `hearing`, or `other` (use sparingly; it matches any predicted type) |

A single moment can produce two rows, for example tiny grey text that is also jargon: `vision` and `understanding`.

## Mapping predictor output to element keys

- **age-anything:** each finding instance's `selector`, matched to the element key. A grouped finding counts for every instance it lists.
- **axe-core / Lighthouse:** each violation node's `target` selector, typed by rule:
  - `color-contrast`, `meta-viewport` → vision;
  - `target-size` → motor;
  - `label`, `link-name`, `button-name` → understanding.
- **LLM persona:** its `element` text, matched by the coder to the element key. Ambiguous matches are listed in an appendix.
