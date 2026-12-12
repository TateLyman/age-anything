/**
 * Agent mode: an AI agent uses a live page *as the simulated person*.
 *
 * What the agent gets (and does not get):
 *   - It SEES only the simulated screen: the age-simulated screenshot, and a
 *     text view in which text the person could not read is hidden or
 *     partly garbled (same legibility maths as the rules, audit/legibility.ts).
 *     Accessible names that are not visible on screen (aria-label on an icon)
 *     are NOT shown: the person cannot see them either.
 *   - Its clicks and taps are PERTURBED: it chooses a control, and the
 *     landing point is drawn from the older-adult pointing model. It is told
 *     where its tap actually landed.
 *   - It runs on a SIMULATED CLOCK: every screen costs reading time, every
 *     choice costs Hick–Hyman decision time and every pointing movement costs
 *     Fitts time, all with older-adult parameters. When the time budget runs
 *     out, the person gives up.
 *   - It has a small MEMORY: `remember` keeps only as many notes as the
 *     person's working-memory capacity (oldest dropped first).
 *
 * The agent logs friction as it goes; the session log (JSON) is the
 * evidence for the fix-and-re-run loop.
 */
import type { Browser, BrowserContext, Page } from "playwright-core";
import { legibilityReference, visionParams } from "../audit/audit.ts";
import type { LegibilityReference, RuleContext } from "../audit/context.ts";
import { assessText } from "../audit/legibility.ts";
import { type AgeProfile, profileFor } from "../audit/profiles.ts";
import { isControl, pointerModel } from "../audit/rules/motor.ts";
import { captureCalibration, collectFontFaces, dominantFont } from "../capture/calibration.ts";
import { newContext } from "../capture/capture.ts";
import type { PageFacts, Rect, Target, TextBlock } from "../capture/facts.ts";
import { extractFacts } from "../capture/inpage.ts";
import { CLI_POLICY, checkTarget, type UrlPolicy } from "../capture/urlpolicy.ts";
import { hickMs, maxReadingWpm, slowingFactor, workingMemoryChunks } from "../science/cognition.ts";
import type { DeviceProfile } from "../science/devices.ts";
import { fittsMs } from "../science/motor.ts";
import type { Correction } from "../science/vision.ts";
import { toRgba } from "../sim/image.ts";
import { simulateVision } from "../sim/pipeline.ts";
import { STEP_MS, withDeadline } from "../util/deadline.ts";
import { decodePng, encodePng } from "../util/png.ts";
import { gaussian, mulberry32 } from "../util/stats.ts";

export interface SessionOptions {
  url: string;
  task: string;
  age: number;
  device: DeviceProfile;
  correction?: Correction;
  light?: "office" | "daylight" | "sunlight";
  /** Simulated seconds before the person gives up. */
  timeBudgetS?: number;
  seed?: number;
  /** Which URLs may load (the MCP server passes a strict policy). */
  policy?: UrlPolicy;
}

export type Readability = "clear" | "hard" | "unreadable";

export interface SeenText {
  text: string;
  readability: Readability;
  /** Why it is hard/unreadable, in plain words. */
  why?: string;
}

export interface SeenTarget {
  id: number;
  /** What the person can see on it (not hidden accessible names). */
  label: string;
  kind: string;
  /** Viewport rectangle in CSS px. */
  rect: Rect;
}

export interface Observation {
  url: string;
  title: string;
  /** Simulated viewport, PNG. */
  image: Uint8Array;
  texts: SeenText[];
  targets: SeenTarget[];
  clockS: number;
  budgetS: number;
  memory: string[];
  memoryCapacity: number;
  gaveUp: boolean;
}

export interface StepLog {
  t: number;
  action: string;
  detail: string;
  costS: number;
  outcome?: "hit" | "miss" | "wrong-target";
}

export type Action =
  | { type: "click"; target: number }
  | { type: "type"; target: number; text: string }
  | { type: "scroll"; direction: "down" | "up" }
  | { type: "back" }
  | { type: "wait"; seconds: number };

/** Garble a fraction of letters deterministically (same text → same result). */
export function garble(text: string, fraction: number): string {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rnd = mulberry32(h >>> 0);
  return [...text].map((ch) => (/\S/.test(ch) && rnd() < fraction ? "▒" : ch)).join("");
}

export class AgentSession {
  readonly id: string;
  readonly profile: AgeProfile;
  private ctx!: BrowserContext;
  private page!: Page;
  private legibility?: LegibilityReference;
  private rand: () => number;
  private clock = 0;
  private memory: string[] = [];
  private targets = new Map<number, Target>();
  private pointer = { x: 0, y: 0 };
  readonly steps: StepLog[] = [];
  readonly friction: { t: number; note: string; target?: string }[] = [];
  private lastFacts?: PageFacts;
  private scrollY = 0;
  private read = new Set<string>();

  private readonly browser: Browser;
  readonly opts: SessionOptions;

  constructor(browser: Browser, opts: SessionOptions) {
    this.browser = browser;
    this.opts = opts;
    this.id = `s${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
    this.profile = profileFor(opts.age, opts.correction ?? "readers");
    this.rand = mulberry32(opts.seed ?? 1);
  }

  get budgetS() {
    return this.opts.timeBudgetS ?? 300;
  }
  get gaveUp() {
    return this.clock >= this.budgetS;
  }
  get memoryCapacity() {
    return Math.max(1, Math.round(workingMemoryChunks(this.profile.age)));
  }

  async start(): Promise<Observation> {
    const policy = this.opts.policy ?? CLI_POLICY;
    const check = checkTarget(this.opts.url, policy);
    if (!check.ok) throw new Error(check.reason);
    this.ctx = await newContext(this.browser, this.opts.device, { policy });
    this.page = await this.ctx.newPage();
    await this.page.goto(check.url.href, { waitUntil: "load", timeout: 45000 });
    await this.page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
    const facts = await this.facts();
    const d = this.opts.device;
    const cal = await captureCalibration(
      this.browser,
      { viewport: d.viewportCss, deviceScaleFactor: d.captureScale, isMobile: d.kind === "phone" || d.kind === "tablet", hasTouch: d.input === "touch" },
      dominantFont(facts.texts),
      await collectFontFaces(this.page).catch(() => [] as string[]),
      policy,
    );
    this.legibility = legibilityReference(cal, this.params(), this.opts.device, this.profile.age);
    this.pointer = { x: this.opts.device.viewportCss.width / 2, y: this.opts.device.viewportCss.height / 2 };
    return this.observe();
  }

  private params() {
    return visionParams(this.profile, this.opts.device, this.opts.light ?? "office");
  }

  private async facts(): Promise<PageFacts> {
    const f = await withDeadline(this.page.evaluate(extractFacts, { maxTexts: 3000, maxTargets: 2000, observedMs: 0 }), STEP_MS * 2, "Reading the page");
    this.scrollY = await withDeadline(
      this.page.evaluate(() => window.scrollY),
      STEP_MS,
      "Reading the scroll position",
    );
    this.lastFacts = f;
    return f;
  }

  private ruleContext(facts: PageFacts): RuleContext {
    return {
      facts,
      device: this.opts.device,
      age: this.profile.age,
      scale: this.opts.device.captureScale,
      coveredHeightCss: 0,
      legibility: this.legibility,
      vision: undefined,
    };
  }

  private inView(r: Rect): boolean {
    const vh = this.opts.device.viewportCss.height;
    const vw = this.opts.device.viewportCss.width;
    return r.w > 0 && r.h > 0 && r.y + r.h > this.scrollY && r.y < this.scrollY + vh && r.x + r.w > 0 && r.x < vw;
  }

  /** What the person perceives of one text block. */
  private see(t: TextBlock, ctx: RuleContext): SeenText {
    const a = assessText(t, ctx);
    const faint = a.margin !== undefined && a.margin < 0.45;
    const dim = a.margin !== undefined && a.margin < 0.75;
    if (a.sizeDeficit > 0.3 || faint) {
      return { text: `[text too ${faint ? "faint" : "small"} to read — about ${t.text.length} characters]`, readability: "unreadable", why: faint ? "too faint" : "too small" };
    }
    if (a.sizeDeficit > 0.1 || dim) {
      const frac = Math.min(0.5, Math.max(a.sizeDeficit > 0.1 ? (a.sizeDeficit - 0.1) * 2 : 0, dim ? (0.75 - (a.margin ?? 1)) * 1.5 : 0, 0.15));
      return { text: garble(t.text, frac), readability: "hard", why: a.sizeDeficit > 0.1 ? "small" : "faint" };
    }
    return { text: t.text, readability: "clear" };
  }

  async observe(): Promise<Observation> {
    const facts = await this.facts();
    const ctx = this.ruleContext(facts);
    const shot = decodePng(await this.page.screenshot({ type: "png", animations: "disabled", caret: "hide", timeout: STEP_MS }));
    const { image } = simulateVision(shot, this.params());
    const texts = facts.texts
      // Text clipped to a pixel or two (screen-reader-only tricks) is not
      // something a sighted person sees, so the agent must not see it either.
      .filter((t) => this.inView(t.rect) && t.rect.w > 2 && t.rect.h > 2)
      .sort((a, b) => a.rect.y - b.rect.y || a.rect.x - b.rect.x)
      .map((t) => this.see(t, ctx));
    this.targets.clear();
    const targets: SeenTarget[] = [];
    for (const t of facts.targets) {
      if (!isControl(t) || !this.inView(t.rect)) continue;
      this.targets.set(t.id, t);
      const visible = t.visibleText.trim();
      const textBlock = facts.texts.find((x) => x.text === visible && this.inView(x.rect));
      let label = visible ? visible : t.placeholder ? `(empty field showing “${t.placeholder}”)` : t.iconOnly ? "[icon without words]" : `[${t.tag}]`;
      if (textBlock) {
        const s = this.see(textBlock, ctx);
        if (s.readability !== "clear") label = s.text;
      }
      targets.push({
        id: t.id,
        label: label.slice(0, 80),
        kind: t.inputType ?? t.role ?? t.tag,
        rect: { x: Math.round(t.rect.x), y: Math.round(t.rect.y - this.scrollY), w: Math.round(t.rect.w), h: Math.round(t.rect.h) },
      });
    }
    // Reading costs time — but only for text not already read in this session.
    const fresh = texts.filter((t) => t.readability !== "unreadable" && !this.read.has(t.text));
    for (const t of fresh) this.read.add(t.text);
    const words = fresh.reduce((n, t) => n + Math.max(1, t.text.split(/\s+/).length, Math.ceil(t.text.length / 4)), 0);
    const readS = Math.min(120, (words / maxReadingWpm(this.profile.age)) * 60 * 0.35); // skimming ~35 % of words (ASSUMPTION)
    this.tick(readS, "look", `screen with ${texts.length} text blocks, ${targets.length} controls`);
    return {
      url: this.page.url(),
      title: facts.title,
      image: encodePng(toRgba(image)),
      texts,
      targets,
      clockS: Math.round(this.clock),
      budgetS: this.budgetS,
      memory: [...this.memory],
      memoryCapacity: this.memoryCapacity,
      gaveUp: this.gaveUp,
    };
  }

  private tick(s: number, action: string, detail: string, outcome?: StepLog["outcome"]) {
    this.clock += s;
    this.steps.push({ t: Math.round(this.clock * 10) / 10, action, detail, costS: Math.round(s * 100) / 100, outcome });
  }

  remember(note: string): string[] {
    this.memory.push(note.slice(0, 200));
    while (this.memory.length > this.memoryCapacity) this.memory.shift();
    return [...this.memory];
  }

  note(text: string, target?: number) {
    const t = target !== undefined ? this.targets.get(target) : undefined;
    this.friction.push({ t: Math.round(this.clock), note: text, target: t?.selector });
  }

  /** Where a tap/click aimed at the centre of `r` actually lands (viewport px). */
  private landing(r: Rect): { x: number; y: number } {
    const cx = r.x + r.w / 2;
    const cy = r.y - this.scrollY + r.h / 2;
    const d = this.opts.device;
    if (d.input === "touch") {
      const { sigmaPx, lapse } = pointerModel(this.profile.age, d);
      if (this.rand() < lapse) {
        // A lapse: the finger slips well off target (≥ 3 σ, random direction).
        const ang = this.rand() * 2 * Math.PI;
        const dist = sigmaPx * (3 + 2 * this.rand());
        return { x: cx + dist * Math.cos(ang), y: cy + dist * Math.sin(ang) };
      }
      return { x: cx + sigmaPx * gaussian(this.rand), y: cy + sigmaPx * gaussian(this.rand) };
    }
    // Mouse: people slow down to the accuracy the target needs; ISO 9241-9
    // assumes endpoints with σ = W / 4.133 (≈ 4 % misses), which also matches
    // the older adults' 4.18 % desktop error rate in Findlater et al. 2013.
    const sx = r.w / 4.133;
    const sy = r.h / 4.133;
    return { x: cx + sx * gaussian(this.rand), y: cy + sy * gaussian(this.rand) };
  }

  async act(a: Action): Promise<{ result: string; observation: Observation }> {
    if (this.gaveUp) return { result: `The person has run out of patience (${this.budgetS} s simulated) and given up.`, observation: await this.observe() };
    let result = "";
    const n = Math.max(1, this.targets.size);
    const decide = hickMs(Math.min(n, 30), this.profile.age) / 1000;
    if (a.type === "click" || a.type === "type") {
      const t = this.targets.get(a.target);
      if (!t) return { result: `There is no control #${a.target} on this screen. Look again.`, observation: await this.observe() };
      const p = this.landing(t.rect);
      const vw = this.opts.device.viewportCss.width;
      const vh = this.opts.device.viewportCss.height;
      p.x = Math.min(vw - 1, Math.max(0, p.x));
      p.y = Math.min(vh - 1, Math.max(0, p.y));
      const dist = Math.hypot(p.x - this.pointer.x, p.y - this.pointer.y);
      const move = fittsMs(Math.max(1, dist), Math.max(1, Math.min(t.rect.w, t.rect.h)), this.profile.age) / 1000;
      this.pointer = p;
      const hit = await withDeadline(
        this.page.evaluate(
          ([x, y, sel]) => {
            const el = document.elementFromPoint(x as number, y as number);
            const target = document.querySelector(sel as string);
            const inside = !!(el && target && (target === el || target.contains(el) || el.contains(target)));
            const ctl = el?.closest("a,button,input,select,textarea,label,summary,[role=button],[role=link],[onclick]");
            const desc = ctl ? (ctl.textContent || (ctl as HTMLInputElement).placeholder || ctl.getAttribute("aria-label") || ctl.tagName.toLowerCase()).trim().slice(0, 60) : null;
            return { inside, desc };
          },
          [p.x, p.y, t.selector] as const,
        ),
        STEP_MS,
        "Clicking",
      );
      if (this.opts.device.input === "touch") await this.page.touchscreen.tap(p.x, p.y);
      else await this.page.mouse.click(p.x, p.y);
      const name = (t.visibleText || t.placeholder || t.tag).slice(0, 60);
      const outcome: StepLog["outcome"] = hit.inside ? "hit" : hit.desc ? "wrong-target" : "miss";
      result =
        outcome === "hit"
          ? `You ${this.verb()} “${name}”.`
          : outcome === "wrong-target"
            ? `You aimed at “${name}” but your ${this.noun()} landed on “${hit.desc}” instead.`
            : `You aimed at “${name}” but your ${this.noun()} landed on empty space next to it.`;
      if (a.type === "type" && outcome === "hit") {
        // Older adults type more slowly; 1.5× general slowing on ~0.3 s/char (ASSUMPTION).
        await this.page.keyboard.type(a.text, { delay: 5 });
        const typeS = a.text.length * 0.3 * slowingFactor(this.profile.age, "nonlexical") * 0.5;
        this.tick(decide + move + typeS, "type", `${name}: “${a.text.slice(0, 40)}”`, outcome);
        result += ` You typed “${a.text}”.`;
      } else {
        this.tick(decide + move, "click", name, outcome);
        if (a.type === "type") result += " Nothing was typed, because the field did not get focus.";
      }
      await this.settle();
    } else if (a.type === "scroll") {
      const vh = this.opts.device.viewportCss.height;
      const dy = (a.direction === "down" ? 1 : -1) * Math.round(vh * 0.7);
      if (this.opts.device.input === "touch")
        await withDeadline(
          this.page.evaluate((d) => window.scrollBy(0, d), dy),
          STEP_MS,
          "Scrolling",
        );
      else await this.page.mouse.wheel(0, dy);
      await this.page.waitForTimeout(250);
      this.tick(1.5, "scroll", a.direction);
      result = `You scrolled ${a.direction}.`;
    } else if (a.type === "back") {
      await this.page.goBack({ waitUntil: "load" }).catch(() => {});
      await this.settle();
      this.tick(decide + 1, "back", "");
      result = "You went back.";
    } else if (a.type === "wait") {
      const s = Math.max(0, Math.min(60, a.seconds));
      await this.page.waitForTimeout(Math.min(5000, s * 1000));
      this.tick(s, "wait", `${s}s`);
      result = `You waited ${s} seconds.`;
    }
    const observation = await this.observe();
    if (observation.gaveUp) result += ` Time is up: the person gives up after ${this.budgetS} s.`;
    return { result, observation };
  }

  private verb() {
    return this.opts.device.input === "touch" ? "tapped" : "clicked";
  }
  private noun() {
    return this.opts.device.input === "touch" ? "tap" : "click";
  }

  private async settle() {
    await this.page.waitForLoadState("load", { timeout: 8000 }).catch(() => {});
    await this.page.waitForTimeout(400);
  }

  summary(outcome?: { success: boolean; notes?: string }) {
    const clicks = this.steps.filter((s) => s.outcome);
    return {
      schemaVersion: 1 as const,
      sessionId: this.id,
      url: this.opts.url,
      finalUrl: this.page?.url(),
      task: this.opts.task,
      profile: { age: this.profile.age, correction: this.profile.correction, device: this.opts.device.id },
      outcome: outcome ?? null,
      gaveUp: this.gaveUp,
      simulatedSeconds: Math.round(this.clock),
      budgetSeconds: this.budgetS,
      clicks: clicks.length,
      misses: clicks.filter((s) => s.outcome !== "hit").length,
      wrongTargets: clicks.filter((s) => s.outcome === "wrong-target").length,
      friction: this.friction,
      steps: this.steps,
      title: this.lastFacts?.title,
    };
  }

  async close() {
    await this.ctx?.close().catch(() => {});
  }
}
