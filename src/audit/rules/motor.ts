/**
 * Motor rules. The core model: when an older adult aims at the centre of a
 * target, the finger or pointer lands at a random spot around it. We model the
 * landing spot as a 2-D Gaussian (σ per axis) plus a small "lapse" chance of
 * missing entirely, fitted to published tap data (see science/motor.ts). From
 * that we compute, for every control on the page:
 *   P(miss)            — landing outside the control
 *   P(wrong neighbour) — landing on a *different* control (worse than a miss)
 */
import type { Rect, Target } from "../../capture/facts.ts";
import { cssPxToMm } from "../../science/devices.ts";
import { DOUBLE_CLICK, fittsMs, hitProbability, landProbability, minSizeForMissRate, mouseSigmaPx, touchLapse, touchSigmaMm } from "../../science/motor.ts";
import { grouped, type Instance, pct, type Rule, r1, short, single } from "../context.ts";
import { STD } from "../standards.ts";
import type { Severity } from "../types.ts";

const NATIVE = new Set(["a", "button", "input", "select", "textarea", "summary", "label", "option"]);
const ROLES = /^(button|link|checkbox|radio|switch|tab|menuitem|option|combobox|slider|textbox|searchbox)$/;
/** A real control: native or ARIA-role control, or an element with a click
 * handler that also *looks* clickable. Generic divs/imgs that merely carry a
 * delegated listener are not counted (they are usually not targets). */
export const isControl = (t: Target) =>
  !t.disabled &&
  t.rect.w > 0 &&
  t.rect.h > 0 &&
  (NATIVE.has(t.tag) || ROLES.test(t.role) || (t.listeners.includes("click") && t.hasVisualAffordance && t.rect.w * t.rect.h < 200 * 200));
const CLICKABLE = isControl;
const label = (t: Target) => short(t.name || t.visibleText || t.tag, 50);

/**
 * Mouse targets. With a mouse, people trade speed for accuracy: they slow
 * down for small targets, so the cost of a small target is mostly TIME, not a
 * fixed miss rate (Fitts's law). We therefore do not predict a mouse miss
 * rate from a fixed scatter (the only older-adult mouse error rate we could
 * verify pools pointing with dragging and steering, so it would overstate
 * misses). Instead: WCAG 2.5.8's 24 px minimum decides severity, and Fitts's
 * law with older-adult parameters estimates the extra time.
 */
function mouseTargets(meta: Rule["meta"], ctx: Parameters<Rule["run"]>[0]) {
  const inst: Instance[] = [];
  const D = 344; // movement distance, px (Findlater et al. 2013 task amplitude)
  for (const t of ctx.facts.targets) {
    if (!CLICKABLE(t) || t.inline) continue;
    const s = Math.min(t.rect.w, t.rect.h);
    if (s >= 24) continue;
    const extra = fittsMs(D, s, ctx.age) - fittsMs(D, 44, ctx.age);
    inst.push({
      selector: t.selector,
      rect: t.rect,
      excerpt: label(t),
      badness: 24 - s,
      severity: s < 16 ? "serious" : "moderate",
      value: s,
      confidence: 0.9,
      measurements: [
        { name: "Smaller side of target", value: s, threshold: 24, unit: "px", direction: "min" },
        { name: "Extra pointing time vs a 44 px target (Fitts, age-adjusted)", value: extra, threshold: 0, unit: "ms", direction: "max" },
      ],
    });
  }
  return grouped(
    meta,
    inst,
    (w, n) => ({
      title: {
        en: n > 1 ? `${n} click targets are smaller than 24 px` : "A click target is smaller than 24 px",
        ja: n > 1 ? `${n}個のクリック対象が24px 未満` : "クリック対象が24px 未満",
      },
      description: {
        en: `"${w.excerpt}" is ${r1(w.value!)} px at its smallest. Older adults point more slowly and less steadily (Fitts slope ≈ 175 vs 100 ms/bit), so small targets cost time and cause slips.`,
        ja: `「${w.excerpt}」は最も狭いところで ${r1(w.value!)}px です。高齢者はポインタの動きが遅く不安定になる（Fitts の傾き 約175 対 100 ms/bit）ため、小さい対象は時間がかかり、押し損ねの原因になります。`,
      },
      fix: {
        en: "Make the clickable area at least 24×24 px (44×44 px recommended for older adults); padding counts.",
        ja: "クリックできる範囲を24×24px 以上（高齢者向けには44×44px を推奨）にしてください。余白も含められます。",
      },
    }),
    { standards: () => [...STD.targetMin(true), ...STD.targetEnhanced()] },
  );
}

/** σ (in CSS px) and lapse for the device's input at this age. */
export function pointerModel(age: number, device: { input: "mouse" | "touch"; mmPerCssPx: number }) {
  if (device.input === "touch") {
    return { sigmaPx: touchSigmaMm(age) / device.mmPerCssPx, lapse: touchLapse(age) };
  }
  // Mouse: Findlater et al. 2013 error rates; lapse is folded into σ.
  return { sigmaPx: age >= 60 ? mouseSigmaPx(age) : mouseSigmaPx(30), lapse: 0 };
}

function overlapX(a: Rect, b: Rect) {
  return Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
}

export const targetMiss: Rule = {
  meta: {
    id: "target-miss-rate",
    domain: "motor",
    title: { en: "Buttons and links are easy to miss", ja: "ボタンやリンクを押し損ねやすい" },
    rationale: {
      en: "Predicts the chance that a tap or click aimed at the centre of each control misses it, using an endpoint-scatter model fitted to older adults' touch data (Kobayashi et al. 2011; Bi et al. 2013) and mouse error rates (Findlater et al. 2013), converted to the device's real millimetres.",
      ja: "各ボタンの中央を狙ったタップやクリックが外れる確率を予測します。高齢者のタッチデータ（小林ら 2011、Bi ら 2013）とマウスの誤り率（Findlater ら 2013）に合わせた着地点のばらつきモデルを、端末の実寸（mm）に換算して使います。",
    },
    citations: ["kobayashi2011", "bi2013", "findlater2013"],
    standards: [...STD.targetMin(false), ...STD.targetEnhanced()],
    uses: ["motor"],
  },
  run(ctx) {
    if (ctx.device.input === "mouse") return mouseTargets(this.meta, ctx);
    const { sigmaPx, lapse } = pointerModel(ctx.age, ctx.device);
    // Size at which aiming scatter alone causes ≤ 5 % misses. Lapses (slips
    // that miss whatever the size) are excluded: no size fixes them.
    const need = minSizeForMissRate(0.05, sigmaPx, 0);
    const inst: Instance[] = [];
    for (const t of ctx.facts.targets) {
      if (!CLICKABLE(t) || t.inline) continue;
      const pMiss = 1 - hitProbability(t.rect.w, t.rect.h, sigmaPx, lapse);
      let sev: Severity | undefined;
      if (pMiss > 0.35) sev = "critical";
      else if (pMiss > 0.2) sev = "serious";
      else if (pMiss > 0.08) sev = "moderate";
      if (!sev) continue;
      const wcagFail = t.rect.w < 24 || t.rect.h < 24;
      inst.push({
        selector: t.selector,
        rect: t.rect,
        excerpt: label(t),
        badness: pMiss,
        severity: sev,
        value: pMiss,
        confidence: wcagFail ? 0.95 : 0.8,
        measurements: [
          { name: "Predicted miss rate", value: pMiss * 100, threshold: 5, unit: "%", direction: "max" },
          { name: "Target width", value: cssPxToMm(t.rect.w, ctx.device), threshold: cssPxToMm(need, ctx.device), unit: "mm", direction: "min" },
          { name: "Target height", value: cssPxToMm(t.rect.h, ctx.device), threshold: cssPxToMm(need, ctx.device), unit: "mm", direction: "min" },
          { name: "Target size (CSS px)", value: Math.min(t.rect.w, t.rect.h), threshold: Math.ceil(need), unit: "px", direction: "min" },
        ],
      });
    }
    const verb = ctx.device.input === "touch" ? { en: "tap", ja: "タップ" } : { en: "click", ja: "クリック" };
    return grouped(
      this.meta,
      inst,
      (w, n) => ({
        title: {
          en: n > 1 ? `${n} controls are missed on ${pct(w.value!)}+ of ${verb.en}s` : `This control is missed on ${pct(w.value!)} of ${verb.en}s`,
          ja: n > 1 ? `${n}個の操作対象で、${verb.ja}が外れやすい（最大${pct(w.value!)}）` : `${verb.ja}の${pct(w.value!)}が外れる`,
        },
        description: {
          en: `A ${ctx.age}-year-old aiming at "${w.excerpt}" misses it about ${pct(w.value!)} of the time (model prediction). Each miss costs time, and often lands on something else.`,
          ja: `${ctx.age}歳の人が「${w.excerpt}」を狙うと、約${pct(w.value!)}の確率で外れます（モデル予測）。外れるたびに時間がかかり、別のものを押してしまうこともあります。`,
        },
        fix: {
          en: `Make the clickable area at least ${Math.ceil(need)}×${Math.ceil(need)} CSS px (${r1(cssPxToMm(need, ctx.device))} mm on this device) — padding counts, the visual size can stay the same.`,
          ja: `押せる範囲を少なくとも ${Math.ceil(need)}×${Math.ceil(need)}px（この端末で約${r1(cssPxToMm(need, ctx.device))}mm）にしてください。余白（padding）も含められるので、見た目の大きさは変えなくても構いません。`,
        },
      }),
      { standards: (sev) => [...STD.targetMin(sev === "critical" || sev === "serious"), ...STD.targetEnhanced()] },
    );
  },
};

export const targetCrowding: Rule = {
  meta: {
    id: "target-crowding",
    domain: "motor",
    title: { en: "Controls are packed so close that the wrong one gets pressed", ja: "操作対象が近すぎて、隣を押してしまう" },
    rationale: {
      en: "For each pair of adjacent controls, computes the probability that a tap aimed at one lands on the other. Pressing the wrong control is worse than a miss: it does something unintended.",
      ja: "隣り合う操作対象の組ごとに、一方を狙ったタップがもう一方に当たる確率を計算します。違うものを押すのは、外れるよりも悪い結果になります（意図しない操作が起きるため）。",
    },
    citations: ["kobayashi2011", "jin2007"],
    standards: STD.targetMin(false),
    uses: ["motor"],
  },
  run(ctx) {
    // Touch only: with a mouse people slow down near small, close targets
    // (Fitts), so crowding costs time rather than wrong presses.
    if (ctx.device.input !== "touch") return [];
    const { sigmaPx } = pointerModel(ctx.age, ctx.device);
    const targets = ctx.facts.targets.filter((t) => CLICKABLE(t) && !t.inline);
    const inst: Instance[] = [];
    // Sort by y so we only compare nearby rows.
    const sorted = [...targets].sort((a, b) => a.rect.y - b.rect.y);
    const reach = 4 * sigmaPx;
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i]!;
      const cx = a.rect.x + a.rect.w / 2;
      const cy = a.rect.y + a.rect.h / 2;
      let worst = 0;
      let worstB: Target | undefined;
      for (let j = 0; j < sorted.length; j++) {
        if (j === i) continue;
        const b = sorted[j]!;
        if (b.rect.y > a.rect.y + a.rect.h + reach) break;
        if (b.rect.y + b.rect.h < a.rect.y - reach) continue;
        if (b.rect.x > a.rect.x + a.rect.w + reach || b.rect.x + b.rect.w < a.rect.x - reach) continue;
        // Overlapping rects are nested (an <a> around a <button>) or on
        // different layers (a pop-up over the page): not side-by-side neighbours.
        const ov = overlapX(a.rect, b.rect) * Math.max(0, Math.min(a.rect.y + a.rect.h, b.rect.y + b.rect.h) - Math.max(a.rect.y, b.rect.y));
        if (ov > 0) continue;
        const p = landProbability(b.rect.x - cx, b.rect.x + b.rect.w - cx, b.rect.y - cy, b.rect.y + b.rect.h - cy, sigmaPx);
        if (p > worst) {
          worst = p;
          worstB = b;
        }
      }
      if (!worstB || worst < 0.03) continue;
      const sev: Severity = worst > 0.12 ? "serious" : worst > 0.06 ? "moderate" : "minor";
      inst.push({
        selector: a.selector,
        rect: a.rect,
        excerpt: `${label(a)} ↔ ${label(worstB)}`,
        badness: worst,
        severity: sev,
        value: worst,
        confidence: 0.75,
        measurements: [{ name: "Chance of pressing the neighbour", value: worst * 100, threshold: 3, unit: "%", direction: "max" }],
      });
    }
    return grouped(this.meta, inst, (w, n) => ({
      title: {
        en: n > 1 ? `${n} controls sit so close that neighbours get pressed by mistake` : "Neighbouring controls get pressed by mistake",
        ja: n > 1 ? `${n}か所で隣の操作対象を押し間違えやすい` : "隣の操作対象を押し間違えやすい",
      },
      description: {
        en: `Aiming at one of "${w.excerpt}" hits the other about ${pct(w.value!)} of the time at age ${ctx.age}.`,
        ja: `「${w.excerpt}」の一方を狙うと、${ctx.age}歳では約${pct(w.value!)}の確率でもう一方を押してしまいます。`,
      },
      fix: {
        en: "Add space between controls (≥ 8 px; Jin et al. found about 3 mm gaps best for older adults) or make them larger.",
        ja: "操作対象の間に余白を入れる（8px 以上。Jin らは高齢者には約3mm の間隔が良いと報告）か、対象を大きくしてください。",
      },
    }));
  },
};

/** Things that need precise or sustained pointer control. */
export const gestures: Rule = {
  meta: {
    id: "demanding-gestures",
    domain: "motor",
    title: { en: "Actions need dragging, double-clicking or long-pressing", ja: "ドラッグ・ダブルクリック・長押しが必要" },
    rationale: {
      en: "Older adults make many more errors on drags, double-clicks (the pointer moves between clicks; the interval is too long) and long presses than on single taps. WCAG 2.2 2.5.7 requires a single-pointer alternative to dragging.",
      ja: "高齢者は、1回のタップに比べてドラッグ、ダブルクリック（クリックの間にポインタが動く・間隔が長すぎる）、長押しで多くの誤りをします。WCAG 2.2 の 2.5.7 は、ドラッグに代わる1回の操作を求めています。",
    },
    citations: ["hollinworth", "findlater2013", "kobayashi2011"],
    standards: [...STD.dragging(true), ...STD.pointerGestures(false)],
    uses: ["motor"],
  },
  run(ctx) {
    const out = [];
    const t = ctx.facts.targets;
    const drag = t.filter((x) => x.draggable || x.inputType === "range" || x.listeners.some((l) => l === "dragstart" || l === "pointermove" || l === "touchmove"));
    // Pointer-move listeners are common for non-drag reasons; only flag those that also look like sliders.
    const dragStrong = drag.filter((x) => x.draggable || x.inputType === "range" || /slider|carousel|swipe|drag/i.test(`${x.role} ${x.selector} ${x.name}`));
    if (dragStrong.length) {
      const w = dragStrong[0]!;
      out.push(
        single(this.meta, {
          idSuffix: "drag",
          severity: "serious",
          title: { en: `${dragStrong.length} control(s) need dragging`, ja: `${dragStrong.length}個の操作でドラッグが必要` },
          description: {
            en: `"${label(w)}" is operated by dragging. Holding contact while moving is hard with tremor or reduced grip; make sure a tap-only alternative exists.`,
            ja: `「${label(w)}」はドラッグで操作します。震えや握力の低下があると、押したまま動かすのは難しくなります。タップだけでできる代替手段を用意してください。`,
          },
          fix: {
            en: "Add buttons (e.g. − / +, previous / next) or a text input as an alternative to dragging.",
            ja: "ドラッグの代わりに、ボタン（−／＋、前へ／次へなど）や入力欄を用意してください。",
          },
          selector: w.selector,
          rect: w.rect,
          excerpt: label(w),
          measurements: [],
          count: dragStrong.length,
          confidence: 0.6,
          instances: dragStrong.slice(0, 25).map((x) => ({ selector: x.selector, rect: x.rect, excerpt: label(x) })),
        }),
      );
    }
    const dbl = t.filter((x) => x.listeners.includes("dblclick"));
    if (dbl.length) {
      const w = dbl[0]!;
      out.push(
        single(this.meta, {
          idSuffix: "dblclick",
          severity: "moderate",
          standards: STD.pointerGestures(false),
          title: { en: `${dbl.length} element(s) respond to double-click`, ja: `${dbl.length}個の要素がダブルクリックで動作` },
          description: {
            en: `Older adults' successful double-clicks are slower (≈ ${DOUBLE_CLICK.olderIntervalMs} ms vs ${DOUBLE_CLICK.youngerIntervalMs} ms between clicks) and ${pct(DOUBLE_CLICK.moveErrorShare)} of their double-click errors come from the pointer moving between clicks.`,
            ja: `高齢者のダブルクリックは間隔が長く（成功時 約${DOUBLE_CLICK.olderIntervalMs}ms、若年者は${DOUBLE_CLICK.youngerIntervalMs}ms）、誤りの${pct(DOUBLE_CLICK.moveErrorShare)}はクリックの間にポインタが動くことで起きます。`,
          },
          fix: { en: "Make the action available with a single click or a visible button.", ja: "1回のクリックか、見えるボタンで同じ操作ができるようにしてください。" },
          selector: w.selector,
          rect: w.rect,
          excerpt: label(w),
          measurements: [],
          count: dbl.length,
          confidence: 0.7,
        }),
      );
    }
    const lp = t.filter((x) => x.listeners.includes("contextmenu") && ctx.device.input === "touch");
    if (lp.length) {
      const w = lp[0]!;
      out.push(
        single(this.meta, {
          idSuffix: "longpress",
          severity: "moderate",
          title: { en: `${lp.length} element(s) use long-press (context menu)`, ja: `${lp.length}個の要素が長押しで動作` },
          description: {
            en: "Long-press actions are invisible and easy to trigger by accident or not at all; many older users never discover them.",
            ja: "長押しの操作は見えず、意図せず起動したり、逆に起動できなかったりします。多くの高齢者は存在に気づきません。",
          },
          fix: { en: "Offer the same action through a visible button or menu.", ja: "同じ操作を、見えるボタンやメニューからもできるようにしてください。" },
          selector: w.selector,
          rect: w.rect,
          excerpt: label(w),
          measurements: [],
          count: lp.length,
          confidence: 0.5,
        }),
      );
    }
    return out;
  },
};

export const hoverOnly: Rule = {
  meta: {
    id: "hover-only-content",
    domain: "motor",
    title: { en: "Content appears only on hover", ja: "マウスを乗せたときだけ表示される" },
    rationale: {
      en: "Menus or details revealed only by hovering need steady pointer control (and do not exist on touch screens). Older adults' pointer paths are slower and less direct, so hover menus collapse while they move.",
      ja: "マウスを乗せたときだけ現れるメニューや情報は、安定したポインタ操作が必要で、タッチ画面では存在しません。高齢者のポインタ移動は遅く回り道になりやすく、移動中にメニューが閉じてしまいます。",
    },
    citations: ["leitao2012", "findlater2013"],
    standards: STD.hoverFocus(),
    uses: ["motor"],
  },
  run(ctx) {
    const rules = ctx.facts.hoverRules.filter((r) => /display|visibility|opacity|max-height|height|transform/.test(r.property));
    if (rules.length === 0) return [];
    const sel = rules
      .slice(0, 3)
      .map((r) => r.selector)
      .join(", ");
    return [
      single(this.meta, {
        severity: ctx.device.input === "touch" ? "moderate" : "minor",
        title: { en: `${rules.length} CSS rule(s) reveal content on hover`, ja: `${rules.length}個の CSS ルールがホバーで内容を表示` },
        description: {
          en: `Rules like ${short(sel, 120)} show or hide content on :hover. Check that the same content opens on click/tap and stays open while the pointer travels.`,
          ja: `${short(sel, 120)} などのルールが :hover で内容を表示・非表示にしています。クリックやタップでも開き、ポインタ移動中も閉じないか確認してください。`,
        },
        fix: {
          en: "Open menus on click/tap, keep them open until dismissed, and add a short close delay.",
          ja: "メニューはクリック／タップで開き、閉じる操作まで開いたままにし、閉じるまでに少し遅延を入れてください。",
        },
        excerpt: short(sel, 120),
        measurements: [],
        count: rules.length,
        confidence: 0.45,
      }),
    ];
  },
};

export const MOTOR_RULES: Rule[] = [targetMiss, targetCrowding, gestures, hoverOnly];
