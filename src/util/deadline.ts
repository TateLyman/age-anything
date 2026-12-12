/**
 * A page under test can run an endless loop, and Playwright then waits for
 * ever on page.evaluate (research/reviews/security.md #4). Every in-page call
 * goes through withDeadline, so one hostile page cannot hang a CI job or an
 * agent session.
 */
export class DeadlineError extends Error {}

export async function withDeadline<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const t = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new DeadlineError(`${what} did not finish within ${Math.round(ms / 1000)} s (the page may be stuck in a loop)`)), ms);
  });
  try {
    return await Promise.race([p, t]);
  } finally {
    clearTimeout(timer);
  }
}

/** Default deadline for one in-page evaluation or screenshot. */
export const STEP_MS = 30_000;
