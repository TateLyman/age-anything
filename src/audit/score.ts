/**
 * Scoring. A single number is what people share, so it must be simple enough
 * to explain in one sentence and hard to game:
 *
 *   domain penalty  P = Σ over findings of  weight(severity) × confidence × (1 + log2(count))
 *   domain score    S = 100 × exp(−P / K),   K = 25
 *   overall         weighted mean of the scores of the domains that were
 *                   TESTED (vision .35, motor .30, cognition .25, hearing .10,
 *                   renormalised over the tested domains)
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
 * - Untested domains (DECISIONS.md D-18): a domain is "not tested" when the
 *   page has nothing its rules examine, e.g. hearing on a page with no audio
 *   or video. Its domain score is still reported as 100 (nothing was found),
 *   but it is listed in `notTested`, reports say "not checked" instead of
 *   "100 · 0 issues", and it is left out of the overall mean, so a page does
 *   not earn up to 10 points for having no video. A domain with any finding
 *   always counts as tested. With the set of tested domains fixed, adding a
 *   finding never raises the score.
 * - The tier word ("Age-Ready", …) is capped by the worst severity (see
 *   report/badge.ts tierFor, DECISIONS.md D-19): a page with a critical
 *   finding is never called better than "Needs work".
 */
import type { PageFacts } from "../capture/facts.ts";
import type { ScoreBreakdown } from "./result.ts";
import { type Domain, type Finding, SEVERITY_WEIGHT } from "./types.ts";

export const DOMAIN_WEIGHTS: Record<Domain, number> = { vision: 0.35, motor: 0.3, cognition: 0.25, hearing: 0.1 };
export const K = 25;
export const DOMAINS = Object.keys(DOMAIN_WEIGHTS) as Domain[];

export function domainPenalty(findings: Finding[], domain: Domain): number {
  let p = 0;
  for (const f of findings) if (f.domain === domain) p += SEVERITY_WEIGHT[f.severity] * f.confidence * (1 + Math.log2(Math.max(1, f.count)));
  return p;
}

/** Which domains a page gives the rules anything to examine. */
export function testedDomains(facts: PageFacts): Record<Domain, boolean> {
  const hasText = facts.texts.length > 0;
  const hasTargets = facts.targets.length > 0;
  return {
    vision: hasText || !!facts.viewportMeta,
    motor: hasTargets || facts.hoverRules.length > 0,
    cognition:
      hasText || hasTargets || facts.movingRegions.length > 0 || facts.overlays.length > 0 || facts.infiniteAnimations > 0 || (facts.metaRefreshSeconds ?? 0) > 0,
    hearing: facts.media.length > 0,
  };
}

export interface ScoreOptions {
  /** Domains the page gave the rules something to examine (default: all).
   * A domain with a finding is always treated as tested. */
  tested?: Partial<Record<Domain, boolean>>;
}

export function score(findings: Finding[], o: ScoreOptions = {}): ScoreBreakdown {
  const byDomain = {} as Record<Domain, number>;
  const notTested: Domain[] = [];
  let sum = 0;
  let weight = 0;
  for (const d of DOMAINS) {
    byDomain[d] = 100 * Math.exp(-domainPenalty(findings, d) / K);
    const tested = (o.tested?.[d] ?? true) || findings.some((f) => f.domain === d);
    if (!tested) {
      notTested.push(d);
      continue;
    }
    sum += DOMAIN_WEIGHTS[d] * byDomain[d];
    weight += DOMAIN_WEIGHTS[d];
  }
  return {
    // Nothing tested at all (e.g. a blank page): nothing was found either.
    overall: weight > 0 ? Math.min(100, sum / weight) : 100,
    byDomain,
    notTested,
    method:
      "Per domain: 100·exp(−P/25), P = Σ severity weight (10/5/2/0.5) × confidence × (1 + log2 count). Overall: weighted mean of the tested domains (seeing .35, pointing .30, understanding .25, hearing .10, renormalised; a domain with nothing to check is left out). The tier word is capped by the worst finding: any critical → at most Needs work; any serious → at most Mostly ready.",
  };
}
