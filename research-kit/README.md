# Research kit

Everything needed to test whether age-anything predicts what older adults actually struggle with. **No study has been run yet**, and nothing in this folder is a result.

| File | What it is |
|---|---|
| [`protocol.md`](protocol.md) | Question, hypotheses, participants, procedure, pre-registered analysis, ethics checklist |
| [`consent.en.md`](consent.en.md) / [`consent.ja.md`](consent.ja.md) | Plain-language information sheet and consent form (placeholders for contact and approval details) |
| [`tasks/`](tasks/) | Task scripts (EN/JA) and the frozen prompt for the LLM-persona baseline |
| [`capture/index.html`](capture/index.html) | Offline observer tool: timer, mis-tap counter, problem log, outcome; exports CSV |
| [`analysis/codebook.md`](analysis/codebook.md) | How notes become coded problems (blind to predictions) |
| [`analysis/analyze.ts`](analysis/analyze.ts) | Precision, recall and F1 per predictor with cluster-bootstrap 95 % CIs; AUC of the score for task success |

```bash
node research-kit/analysis/analyze.ts path/to/data --boot 10000 --seed 1 > results.json
```

The analysis is tested on a hand-written **synthetic** fixture (`test/fixtures/study-synthetic/`), never on made-up "results".

Before recruiting anyone, complete protocol §9: supervisor, ethics review and pre-registration.
