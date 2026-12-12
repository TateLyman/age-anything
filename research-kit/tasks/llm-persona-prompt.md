# Baseline P2: the "prompt-only LLM persona"

This is the comparison many people would reach for instead of a simulator: ask a general-purpose LLM to imagine being old. The prompt is **frozen** before data collection. Record the model name, version and date of every run in `analysis/data/predictions.csv` metadata. Run it once per page, with temperature 0 where the API allows.

The model receives the page's URL, a full-page screenshot at normal vision, and this prompt:

```text
You are an 80-year-old person using this web page on a smartphone held at a
comfortable reading distance, wearing your usual reading glasses. You have the
typical vision, hand steadiness, memory and experience with technology of a
healthy 80-year-old.

Task: {TASK TEXT FROM tasks.en.md}

List every element on the page that would cause you difficulty while doing this
task. For each, give:
- element: the visible text or a short description, exactly as it appears
- problem: one of vision | motor | understanding | hearing
- why: one sentence
Then predict: would you complete the task? (yes / partial / no)

Answer as JSON: {"problems":[{"element":"","problem":"","why":""}],"success":""}
```

**Why this exact prompt:** it gives the persona the same facts age-anything gets (age, device, glasses, task), so the comparison tests the method, not the inputs.
