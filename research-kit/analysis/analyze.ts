/**
 * Pre-registered analysis for the validation study (research-kit/protocol.md §7).
 *
 *   node research-kit/analysis/analyze.ts <data-dir> [--min-participants 1] [--boot 10000] [--seed 1]
 *
 * Input CSVs in <data-dir> (UTF-8, header row):
 *   coded-observations.csv  participant,page,element,type     (blind-coded observed problems)
 *   predictions.csv         predictor,page,element,type       (P1–P4 mapped to the same element keys)
 *   relevant.csv            page,element                      (task-relevant elements, the denominator for precision)
 *   tasks.csv               participant,page,task,success,score   (success: yes|partial|no; score: age-anything score for that participant's profile)
 *
 * Output: JSON with precision, recall and F1 per predictor, the bootstrap 95 % CI
 * for each, paired differences between predictors, and the AUC of the score
 * for task success. Nothing here knows what result we hope for.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

export type Row = Record<string, string>;

export function parseCsv(text: string): Row[] {
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((x) => x !== "")) rows.push(row);
  const [head, ...body] = rows;
  if (!head) return [];
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}

/** Deterministic RNG so every number in the paper can be regenerated exactly. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const key = (page: string, element: string) => `${page}\u0000${element}`;

export interface Data {
  observations: Row[];
  predictions: Row[];
  relevant: Row[];
  tasks: Row[];
}

export interface Metrics {
  precision: number;
  recall: number;
  f1: number;
  flagged: number;
  truth: number;
  hits: number;
}

/**
 * Precision and recall of one predictor, given which participants are "in"
 * the sample (with multiplicity, for the bootstrap).
 * A problem is "true" if observed for ≥ minParticipants participants.
 * A prediction matches if same page and element and a compatible type
 * ("other" in the observation matches any predicted type).
 */
export function metrics(d: Data, predictor: string, weights: Map<string, number>, pages: Map<string, number>, minParticipants: number): Metrics {
  const relevant = new Set(d.relevant.map((r) => key(r.page!, r.element!)));
  const seen = new Map<string, { n: number; types: Set<string> }>();
  const counted = new Set<string>();
  for (const o of d.observations) {
    const w = weights.get(o.participant!) ?? 0;
    const pw = pages.get(o.page!) ?? 0;
    if (!w || !pw) continue;
    const k = key(o.page!, o.element!);
    // A participant counts once per element, but bootstrap copies count separately.
    const ck = `${o.participant}\u0000${k}`;
    const s = seen.get(k) ?? { n: 0, types: new Set<string>() };
    if (!counted.has(ck)) {
      s.n += w;
      counted.add(ck);
    }
    s.types.add(o.type!);
    seen.set(k, s);
  }
  let truthW = 0;
  let flaggedW = 0;
  let hitsW = 0;
  const truth = new Map<string, Set<string>>();
  for (const [k, s] of seen) if (s.n >= minParticipants) truth.set(k, s.types);
  for (const [k] of truth) truthW += pages.get(k.split("\u0000")[0]!) ?? 0;
  const flagged = new Map<string, Set<string>>();
  for (const p of d.predictions) {
    if (p.predictor !== predictor) continue;
    const k = key(p.page!, p.element!);
    if (!relevant.has(k) || !(pages.get(p.page!) ?? 0)) continue;
    const t = flagged.get(k) ?? new Set<string>();
    t.add(p.type!);
    flagged.set(k, t);
  }
  for (const [k, types] of flagged) {
    const pw = pages.get(k.split("\u0000")[0]!) ?? 0;
    flaggedW += pw;
    const tt = truth.get(k);
    if (tt && (tt.has("other") || [...types].some((t) => tt.has(t)))) hitsW += pw;
  }
  const precision = flaggedW ? hitsW / flaggedW : Number.NaN;
  const recall = truthW ? hitsW / truthW : Number.NaN;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : Number.NaN;
  return { precision, recall, f1, flagged: flaggedW, truth: truthW, hits: hitsW };
}

/** Area under the ROC curve: probability a random success has a higher score than a random failure (ties count ½). */
export function auc(scores: number[], success: boolean[]): number {
  const pos = scores.filter((_, i) => success[i]);
  const neg = scores.filter((_, i) => !success[i]);
  if (!pos.length || !neg.length) return Number.NaN;
  let s = 0;
  for (const p of pos) for (const n of neg) s += p > n ? 1 : p === n ? 0.5 : 0;
  return s / (pos.length * neg.length);
}

function percentile(xs: number[], q: number): number {
  const v = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return Number.NaN;
  const i = (v.length - 1) * q;
  const lo = Math.floor(i);
  return v[lo]! + (v[Math.min(v.length - 1, lo + 1)]! - v[lo]!) * (i - lo);
}

const ci = (xs: number[]) => [percentile(xs, 0.025), percentile(xs, 0.975)] as const;

function resample<T>(items: T[], rnd: () => number): Map<T, number> {
  const m = new Map<T, number>();
  for (let i = 0; i < items.length; i++) {
    const it = items[Math.floor(rnd() * items.length)]!;
    m.set(it, (m.get(it) ?? 0) + 1);
  }
  return m;
}

export function analyse(d: Data, o: { minParticipants?: number; boot?: number; seed?: number } = {}) {
  const minP = o.minParticipants ?? 1;
  const B = o.boot ?? 10_000;
  const rnd = mulberry32(o.seed ?? 1);
  const participants = [...new Set(d.observations.map((r) => r.participant!).concat(d.tasks.map((r) => r.participant!)))].sort();
  const pages = [...new Set(d.relevant.map((r) => r.page!))].sort();
  const predictors = [...new Set(d.predictions.map((r) => r.predictor!))].sort();
  const all = (xs: string[]) => new Map(xs.map((x) => [x, 1]));

  const point = Object.fromEntries(predictors.map((p) => [p, metrics(d, p, all(participants), all(pages), minP)]));
  const boots: Record<string, { precision: number[]; recall: number[]; f1: number[] }> = Object.fromEntries(
    predictors.map((p) => [p, { precision: [], recall: [], f1: [] }]),
  );
  const aucBoot: number[] = [];
  const taskRows = d.tasks.filter((t) => t.score !== "" && Number.isFinite(Number(t.score)));
  for (let b = 0; b < B; b++) {
    // Cluster bootstrap: resample participants, and pages within the sample.
    const pw = resample(participants, rnd);
    const gw = resample(pages, rnd);
    for (const p of predictors) {
      const m = metrics(d, p, pw, gw, minP);
      boots[p]!.precision.push(m.precision);
      boots[p]!.recall.push(m.recall);
      boots[p]!.f1.push(m.f1);
    }
    const s: number[] = [];
    const y: boolean[] = [];
    for (const t of taskRows) {
      const w = (pw.get(t.participant!) ?? 0) * (gw.get(t.page!) ?? 0);
      for (let k = 0; k < w; k++) {
        s.push(Number(t.score));
        y.push(t.success === "yes");
      }
    }
    aucBoot.push(auc(s, y));
  }
  const predictorsOut = Object.fromEntries(
    predictors.map((p) => [
      p,
      {
        ...point[p],
        precisionCI: ci(boots[p]!.precision),
        recallCI: ci(boots[p]!.recall),
        f1CI: ci(boots[p]!.f1),
      },
    ]),
  );
  const differences: Record<string, { recall: readonly [number, number]; precision: readonly [number, number] }> = {};
  for (const a of predictors)
    for (const b of predictors) {
      if (a >= b) continue;
      const diff = (k: "precision" | "recall") => ci(boots[a]![k].map((v, i) => v - boots[b]![k][i]!));
      differences[`${a} − ${b}`] = { recall: diff("recall"), precision: diff("precision") };
    }
  return {
    n: { participants: participants.length, pages: pages.length, observations: d.observations.length, tasks: taskRows.length },
    settings: { minParticipants: minP, bootstrap: B, seed: o.seed ?? 1 },
    predictors: predictorsOut,
    differences,
    taskSuccess: {
      auc: auc(
        taskRows.map((t) => Number(t.score)),
        taskRows.map((t) => t.success === "yes"),
      ),
      aucCI: ci(aucBoot),
    },
  };
}

export function loadData(dir: string): Data {
  const read = (f: string) => parseCsv(readFileSync(join(dir, f), "utf8"));
  return { observations: read("coded-observations.csv"), predictions: read("predictions.csv"), relevant: read("relevant.csv"), tasks: read("tasks.csv") };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("analyze.ts")) {
  const [dir, ...rest] = process.argv.slice(2);
  if (!dir) {
    console.error("usage: node research-kit/analysis/analyze.ts <data-dir> [--min-participants 1] [--boot 10000] [--seed 1]");
    process.exit(2);
  }
  const flag = (n: string, d: number) => {
    const i = rest.indexOf(n);
    return i >= 0 ? Number(rest[i + 1]) : d;
  };
  const out = analyse(loadData(dir), { minParticipants: flag("--min-participants", 1), boot: flag("--boot", 10_000), seed: flag("--seed", 1) });
  console.log(JSON.stringify(out, null, 2));
}
