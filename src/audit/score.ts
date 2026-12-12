/**
 * Scoring. A single number is what people share, so it must be simple enough
 * to explain in one sentence and hard to game:
 *
 *   domain penalty  P = Σ over findings of  weight(severity) × confidence × (1 + log2(count))
 *   domain score    S = 100 × exp(−P / K),   K = 25
 *   overall         weighted mean of domain scores
 *                   (vision .35, motor .30, cognition .25, hearing .10)
 *
 * - log2(count): 40 tiny links are worse than 1, but not 40× worse (they
 *   usually share one CSS rule and one fix).
 * - exp(−P/K): never negative, and each extra problem costs a little less
 *   than the one before. With K = 25, one critical finding alone gives 67,
 *   one serious 82, one moderate 92, one minor 98.
 * - Weights reflect how often each domain blocks a task in the older-adult
 *   usability literature (vision and motor problems dominate). They are a
 *   design choice, recorded in DECISIONS.md, and the validation study tests
 *   whether the score predicts real task success.
 */
import type { ScoreBreakdown } from "./result.ts";
import { type Domain, type Finding, SEVERITY_WEIGHT } from "./types.ts";

export const DOMAIN_WEIGHTS: Record<Domain, number> = { vision: 0.35, motor: 0.3, cognition: 0.25, hearing: 0.1 };
export const K = 25;

export function domainPenalty(findings: Finding[], domain: Domain): number {
  let p = 0;
  for (const f of findings) if (f.domain === domain) p += SEVERITY_WEIGHT[f.severity] * f.confidence * (1 + Math.log2(Math.max(1, f.count)));
  return p;
}

export function score(findings: Finding[]): ScoreBreakdown {
  const byDomain = {} as Record<Domain, number>;
  let overall = 0;
  for (const d of Object.keys(DOMAIN_WEIGHTS) as Domain[]) {
    byDomain[d] = 100 * Math.exp(-domainPenalty(findings, d) / K);
    overall += DOMAIN_WEIGHTS[d] * byDomain[d];
  }
  return {
    overall,
    byDomain,
    method:
      "Per domain: 100·exp(−P/25), P = Σ severity weight (10/5/2/0.5) × confidence × (1 + log2 count). Overall: weighted mean (seeing .35, pointing .30, understanding .25, hearing .10).",
  };
}
