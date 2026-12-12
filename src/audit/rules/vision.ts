/**
 * Vision rules. The first two are the heart of age-anything: they measure
 * text in the SIMULATED image (what the older eye receives) and against the
 * reading research, rather than only checking declared CSS values.
 */

import { criticalPrintSizeLogMAR, logMARFromXHeightArcmin } from "../../science/cognition.ts";
import { cssPxToArcmin } from "../../science/devices.ts";
import { lensRgbMatrix, REFERENCE_AGE } from "../../science/vision.ts";
import { luminance, srgbToLinear } from "../../sim/image.ts";
import { interp } from "../../util/stats.ts";
import { contrastRatio, measureTextContrast, over } from "../color.ts";
import { grouped, type Instance, pct, type Rule, r1, short, single } from "../context.ts";
import { STD } from "../standards.ts";
import { isCjkText } from "../text.ts";
import type { Severity } from "../types.ts";

const BLACK = { r: 0, g: 0, b: 0, a: 1 };
const WHITE = { r: 255, g: 255, b: 255, a: 1 };

/** Michelson luminance contrast of two sRGB colours after screen reflections
 * (uniform veil, relative to white) and the ageing lens (white re-adapted). */
export function michelsonAtEye(fg: { r: number; g: number; b: number }, bg: { r: number; g: number; b: number }, age: number, veil: number): number {
  const m = lensRgbMatrix(Math.max(REFERENCE_AGE, age)).matrix;
  const lum = (c: { r: number; g: number; b: number }) => {
    const v = [srgbToLinear(c.r / 255), srgbToLinear(c.g / 255), srgbToLinear(c.b / 255)].map((x) => (x + veil) / (1 + veil));
    const r = m[0] * v[0]! + m[1] * v[1]! + m[2] * v[2]!;
    const g = m[3] * v[0]! + m[4] * v[1]! + m[5] * v[2]!;
    const b = m[6] * v[0]! + m[7] * v[1]! + m[8] * v[2]!;
    return luminance(r, g, b);
  };
  const f = lum(fg);
  const k = lum(bg);
  return Math.abs(f - k) / Math.max(1e-6, f + k);
}

const inCapture = (y: number, h: number, covered: number) => y + h <= covered;

/**
 * Text that is big enough but arrives at the eye too faint.
 *
 * For each text element we measure stroke contrast in the SIMULATED page and
 * compare it with the yardstick: black-on-white text, same font, at the
 * person's critical print size, put through the same simulation (see
 * capture/calibration.ts). Text that is at least that big but reaches the eye
 * with less contrast than the yardstick is flagged. (Text that is too small is
 * the job of text-below-critical-print-size, so the two never double-count.)
 */
export const textLegibility: Rule = {
  meta: {
    id: "text-legibility-loss",
    domain: "vision",
    title: { en: "Text is too faint for older eyes", ja: "高齢の目には文字が薄すぎる" },
    rationale: {
      en: "Measures each text's stroke contrast after simulating the older eye (lens, straylight, focus at the real viewing distance, contrast-sensitivity loss) and compares it with black text at the smallest size this person reads at full speed, simulated the same way. Text that arrives fainter than that yardstick is hard to read even when it is large and passes WCAG.",
      ja: "高齢の目（水晶体、眼内散乱光、実際の視距離でのピント、コントラスト感度の低下）をシミュレーションした後の文字の線のコントラストを測り、その人がすらすら読める最小サイズの黒い文字（同じ方法でシミュレーション）と比べます。この基準より薄く届く文字は、大きくて WCAG を満たしていても読みにくくなります。",
    },
    citations: ["peli1990", "georgesonSullivan1975", "mantiukRamponi", "owsley1983", "cie146", "calabrese2016"],
    standards: STD.contrastEnhanced(),
    uses: ["csf", "defocus", "scatter", "lens", "pupil", "situational"],
  },
  run(ctx) {
    const ref = ctx.legibility;
    if (!ctx.original || !ctx.aged || !ref || !(ref.atCps > 0) || ref.curve.length < 2) return [];
    const inst: Instance[] = [];
    for (const t of ctx.facts.texts) {
      if (t.rect.w < 4 || t.rect.h < 4 || t.text.length < 2 || !inCapture(t.rect.y, t.rect.h, ctx.coveredHeightCss)) continue;
      // Size problems are reported by the size rules.
      const xArc = cssPxToArcmin(t.xHeightPx, ctx.device);
      if (xArc < ref.cpsArcmin) continue;
      const a = measureTextContrast(ctx.aged, t.rect, ctx.scale);
      const o = measureTextContrast(ctx.original, t.rect, ctx.scale);
      if (!a || !o || o.inkCoverage < 0.01 || o.michelson < 0.02) continue;
      // Contrast at the eye = (colour contrast after screen reflections and
      // the ageing lens) × (share of contrast that text of this size keeps
      // through blur, straylight and contrast-sensitivity loss, read off the
      // black reference text of the same size). Using the reference for the
      // spatial part avoids pixel-measurement noise on individual elements.
      // Yardstick: black-on-white text at the critical print size.
      const keptHere = interp(
        ref.curve.map((c) => [c.xHeightArcmin, c.aged / c.orig] as const),
        xArc,
      );
      const veil = ctx.vision?.ambientVeilRel ?? 0;
      let eye: number;
      let colourContrast: number;
      if (!t.backgroundUncertain) {
        colourContrast = michelsonAtEye(over(t.color, t.domBackground), t.domBackground, 0, 0);
        eye = michelsonAtEye(over(t.color, t.domBackground), t.domBackground, ctx.age, veil) * keptHere;
      } else {
        // Image/gradient background: fall back to pixels (less precise).
        colourContrast = Math.min(
          1,
          o.michelson /
            interp(
              ref.curve.map((c) => [c.xHeightArcmin, c.orig] as const),
              xArc,
            ),
        );
        eye = colourContrast * Math.min(1.2, a.michelson / o.michelson);
      }
      const yardstick = michelsonAtEye(BLACK, WHITE, ctx.age, veil) * ref.atCps;
      const margin = eye / yardstick;
      const kept = eye / Math.max(1e-6, colourContrast);
      // margin < 1 means fainter at the eye than black text at the critical
      // print size. Reading speed is flat over a wide range of high contrast
      // and only drops as contrast nears threshold, so a small shortfall does
      // not matter: we flag below 75 % (moderate) and 45 % (serious). These
      // cut-points are heuristics, recorded in DECISIONS.md, that the
      // validation study is designed to calibrate.
      let sev: Severity | undefined;
      if (margin < 0.45) sev = "serious";
      else if (margin < 0.75) sev = "moderate";
      if (!sev) continue;
      if (t.role === "placeholder" || t.role === "caption") sev = sev === "serious" ? "moderate" : "minor";
      inst.push({
        selector: t.selector,
        rect: t.rect,
        excerpt: short(t.text),
        badness: 1 - margin,
        severity: sev,
        value: margin,
        confidence: t.backgroundUncertain ? 0.6 : 0.8,
        measurements: [
          { name: "Contrast at the eye vs. black text at critical print size", value: margin * 100, threshold: 75, unit: "%", direction: "min" },
          { name: "Colour contrast (Michelson)", value: colourContrast, threshold: 0, unit: "", direction: "min" },
          { name: "Share of that contrast reaching the eye", value: kept * 100, threshold: ref.atCps * 100, unit: "%", direction: "min" },
        ],
      });
    }
    return grouped(this.meta, inst, (w, n) => ({
      title: {
        en: n > 1 ? `${n} text elements are too faint for older eyes` : "Text is too faint for older eyes",
        ja: n > 1 ? `${n}か所の文字が高齢の目には薄すぎる` : "文字が高齢の目には薄すぎる",
      },
      description: {
        en: `After simulating the eye at ${ctx.age}, this text reaches the retina with ${pct(w.value!)} of the contrast that plain black text of a comfortably readable size does. Light grey, thin or coloured lettering loses contrast first.`,
        ja: `${ctx.age}歳の目をシミュレーションすると、この文字が網膜に届くコントラストは、楽に読めるサイズの黒い文字の ${pct(w.value!)} しかありません。薄い灰色・細い・色付きの文字ほど先にコントラストを失います。`,
      },
      fix: {
        en: "Darken the text (aim for ≥ 7:1), use a regular or bold weight instead of light/thin, and avoid placing text on tinted or image backgrounds.",
        ja: "文字色を濃くし（7:1 以上が目安）、細い書体ではなく標準か太字を使い、色付きや画像の背景に文字を置かないでください。",
      },
    }));
  },
};

/** Running text smaller than the reader's critical print size. */
export const textSize: Rule = {
  meta: {
    id: "text-below-critical-print-size",
    domain: "vision",
    title: { en: "Text is too small to read at full speed", ja: "文字が小さく、すらすら読めない" },
    rationale: {
      en: "Compares each text's x-height, as a visual angle at the device's real viewing distance, with the MNREAD critical print size for the simulated age (Calabrèse et al. 2016): below it, reading speed drops rapidly. Assumes the person wears their usual reading correction. Applies to Latin-script text.",
      ja: "各文字の x ハイト（実際の視距離での視角）を、その年齢の MNREAD 臨界文字サイズ（Calabrèse ら 2016）と比較します。これより小さいと読書速度が急に落ちます。普段の老眼鏡を使っている前提です。ラテン文字が対象です。",
    },
    citations: ["calabrese2016"],
    standards: STD.resize(false),
    uses: ["acuity"],
  },
  run(ctx) {
    const cps = criticalPrintSizeLogMAR(ctx.age);
    const inst: Instance[] = [];
    for (const t of ctx.facts.texts) {
      if (t.text.length < 3 || isCjkText(t.text, t.lang)) continue;
      const arcmin = cssPxToArcmin(t.xHeightPx, ctx.device);
      const logMAR = logMARFromXHeightArcmin(arcmin);
      const deficit = cps - logMAR;
      if (deficit <= 0) continue;
      let sev: Severity = deficit > 0.2 ? "serious" : deficit > 0.1 ? "moderate" : "minor";
      if (t.role === "caption" || t.role === "placeholder") sev = sev === "serious" ? "moderate" : "minor";
      const needPx = t.fontSizePx * 10 ** deficit;
      inst.push({
        selector: t.selector,
        rect: t.rect,
        excerpt: short(t.text),
        badness: deficit,
        severity: sev,
        value: needPx,
        measurements: [
          { name: "Print size (logMAR, from x-height)", value: logMAR, threshold: cps, unit: "logMAR", direction: "min" },
          { name: "x-height visual angle", value: arcmin, threshold: 5 * 10 ** cps, unit: "arcmin", direction: "min" },
          { name: "Font size", value: t.fontSizePx, threshold: needPx, unit: "px", direction: "min" },
        ],
      });
    }
    return grouped(this.meta, inst, (w, n) => ({
      title: {
        en: n > 1 ? `${n} text elements are too small to read comfortably` : "Text is too small to read comfortably",
        ja: n > 1 ? `${n}か所の文字が小さすぎる` : "文字が小さすぎる",
      },
      description: {
        en: `At ${ctx.device.viewingDistanceCm} cm this text is below the size at which a ${ctx.age}-year-old can read at full speed (MNREAD critical print size). Reading slows sharply and errors rise.`,
        ja: `${ctx.device.viewingDistanceCm}cm の距離では、${ctx.age}歳の人がすらすら読めるサイズ（MNREAD 臨界文字サイズ）を下回ります。読む速さが大きく落ち、読み間違いが増えます。`,
      },
      fix: {
        en: `Use at least ${Math.ceil(w.value!)} px for this text at this font, and respect user zoom.`,
        ja: `この書体では少なくとも ${Math.ceil(w.value!)}px にし、利用者の拡大操作を妨げないでください。`,
      },
    }));
  },
};

/** Japanese/CJK text below Digital Agency (デジタル庁) design-system sizes. */
export const cjkTextSize: Rule = {
  meta: {
    id: "cjk-text-size",
    domain: "vision",
    title: { en: "Japanese/Chinese text is too small", ja: "日本語・中国語の文字が小さすぎる" },
    rationale: {
      en: "Japanese and Chinese characters pack many strokes into one em, so they need more size than Latin letters. Japan's Digital Agency design system sets 16 CSS px as the baseline for body text and does not allow sizes under 14 px in principle; we apply the same line to Chinese.",
      ja: "日本語の文字は1文字に多くの画数が入るため、ラテン文字より大きなサイズが必要です。デジタル庁デザインシステムは本文16px を基準とし、14px 未満を原則として使わないとしています。",
    },
    citations: ["digitalAgencyDS"],
    standards: STD.resize(false),
    uses: ["acuity"],
  },
  run(ctx) {
    const inst: Instance[] = [];
    for (const t of ctx.facts.texts) {
      if (t.text.length < 2 || !isCjkText(t.text, t.lang)) continue;
      if (t.fontSizePx >= 16) continue;
      const sev: Severity = t.fontSizePx < 14 ? (t.role === "caption" ? "moderate" : "serious") : "minor";
      inst.push({
        selector: t.selector,
        rect: t.rect,
        excerpt: short(t.text, 40),
        badness: 16 - t.fontSizePx,
        severity: sev,
        value: t.fontSizePx,
        measurements: [{ name: "Font size", value: t.fontSizePx, threshold: 16, unit: "px", direction: "min" }],
      });
    }
    return grouped(this.meta, inst, (w, n) => ({
      title: {
        en: n > 1 ? `${n} Japanese/Chinese text elements are too small` : "Japanese/Chinese text is too small",
        ja: n > 1 ? `${n}か所の日本語・中国語が小さすぎる` : "日本語・中国語の文字が小さすぎる",
      },
      description: {
        en: `This text is ${r1(w.value!)} px. Kanji with many strokes blur together at small sizes, especially for older readers.`,
        ja: `この文字は ${r1(w.value!)}px です。画数の多い漢字は、小さいと線がつぶれて判別しにくくなります。高齢の方では特にそうです。`,
      },
      fix: { en: "Use at least 16 px for Japanese body text and never under 14 px.", ja: "本文は16px 以上にし、14px 未満は使わないでください。" },
    }));
  },
};

/** WCAG 1.4.3 contrast, measured on declared colours (pixels when the
 * background is an image/gradient). */
export const contrastMinimum: Rule = {
  meta: {
    id: "contrast-minimum",
    domain: "vision",
    title: { en: "Text contrast is below WCAG minimum", ja: "文字のコントラストが WCAG の最低基準未満" },
    rationale: {
      en: "WCAG 2.2 SC 1.4.3 (JIS X 8341-3 1.4.3) requires 4.5:1 for normal text and 3:1 for large text. Older eyes lose contrast first, so failing this is especially costly.",
      ja: "WCAG 2.2 達成基準 1.4.3（JIS X 8341-3 1.4.3）は、通常の文字で 4.5:1、大きな文字で 3:1 を求めています。加齢でまずコントラスト感度が落ちるため、特に影響が大きくなります。",
    },
    citations: ["wcag22", "jisx8341"],
    standards: STD.contrastMin(true),
    uses: [],
  },
  run(ctx) {
    const inst: Instance[] = [];
    for (const t of ctx.facts.texts) {
      if (t.text.length < 2) continue;
      if (t.role === "placeholder") continue; // placeholders are exempt-ish; handled by cognition rule
      const large = t.fontSizePx >= 24 || (t.fontSizePx >= 18.66 && t.fontWeight >= 700);
      const need = large ? 3 : 4.5;
      let ratio: number | undefined;
      if (!t.backgroundUncertain) ratio = contrastRatio(over(t.color, t.domBackground), t.domBackground);
      else if (ctx.original && inCapture(t.rect.y, t.rect.h, ctx.coveredHeightCss)) ratio = measureTextContrast(ctx.original, t.rect, ctx.scale)?.ratio;
      if (ratio === undefined || ratio >= need) continue;
      inst.push({
        selector: t.selector,
        rect: t.rect,
        excerpt: short(t.text),
        badness: need / ratio,
        severity: ratio < need / 1.5 ? "serious" : "moderate",
        value: ratio,
        confidence: t.backgroundUncertain ? 0.6 : 0.95,
        measurements: [{ name: "Contrast ratio", value: ratio, threshold: need, unit: ":1", direction: "min" }],
      });
    }
    return grouped(this.meta, inst, (w, n) => ({
      title: {
        en: n > 1 ? `${n} text elements fail WCAG contrast` : "Text fails WCAG contrast",
        ja: n > 1 ? `${n}か所の文字がコントラスト基準未満` : "文字がコントラスト基準未満",
      },
      description: {
        en: `Contrast is ${r1(w.value!)}:1. This fails WCAG 2.2 for everyone, and older readers are affected most.`,
        ja: `コントラスト比は ${r1(w.value!)}:1 です。WCAG 2.2 を満たしておらず、特に高齢の方に影響します。`,
      },
      fix: {
        en: "Darken the text or lighten the background to reach at least 4.5:1 (7:1 recommended for older readers).",
        ja: "文字を濃くするか背景を明るくして、4.5:1 以上（高齢者向けには 7:1 を推奨）にしてください。",
      },
    }));
  },
};

export const zoomBlocked: Rule = {
  meta: {
    id: "zoom-blocked",
    domain: "vision",
    title: { en: "Pinch-zoom is disabled", ja: "ピンチで拡大できない" },
    rationale: {
      en: "A viewport meta tag with user-scalable=no or maximum-scale below 2 stops people from enlarging text — the single most common coping strategy of older smartphone users.",
      ja: "viewport の meta タグで user-scalable=no や maximum-scale が2未満に設定されていると、文字を拡大できません。高齢のスマホ利用者が最もよく使う対処法が封じられます。",
    },
    citations: ["wcag22"],
    standards: STD.resize(true),
    uses: [],
  },
  run(ctx) {
    const vm = ctx.facts.viewportMeta;
    if (!vm) return [];
    const noScale = /user-scalable\s*=\s*(no|0)/i.test(vm);
    const max = vm.match(/maximum-scale\s*=\s*([\d.]+)/i);
    const maxScale = max ? Number(max[1]) : Infinity;
    if (!noScale && maxScale >= 2) return [];
    return [
      single(this.meta, {
        severity: "serious",
        title: this.meta.title,
        description: { en: `The page sets "${vm}", which blocks pinch-zoom.`, ja: `ページが「${vm}」を指定しているため、ピンチによる拡大ができません。` },
        fix: {
          en: 'Remove user-scalable=no and maximum-scale (use "width=device-width, initial-scale=1").',
          ja: "user-scalable=no と maximum-scale を削除してください（width=device-width, initial-scale=1 を使用）。",
        },
        excerpt: vm,
        measurements: [{ name: "maximum-scale", value: noScale ? 1 : maxScale, threshold: 2, unit: "×", direction: "min" }],
        count: 1,
        confidence: 0.98,
      }),
    ];
  },
};

export const lineHeight: Rule = {
  meta: {
    id: "line-height-tight",
    domain: "vision",
    title: { en: "Lines are packed too tightly", ja: "行間が狭すぎる" },
    rationale: {
      en: "Paragraphs with line height under 1.5× the font size are harder to track from line to line, especially with reduced acuity. WCAG 1.4.8 (AAA) and the Digital Agency design system recommend ≥ 1.5.",
      ja: "行間が文字サイズの1.5倍未満の段落は、次の行を追いにくくなります。視力が落ちると特にそうです。WCAG 1.4.8（AAA）とデジタル庁デザインシステムは1.5以上を推奨しています。",
    },
    citations: ["wcag22", "digitalAgencyDS"],
    standards: STD.visualPresentation(),
    uses: [],
  },
  run(ctx) {
    const inst: Instance[] = [];
    for (const t of ctx.facts.texts) {
      if (t.lines < 3 || t.role !== "body") continue;
      const ratio = t.lineHeightPx / t.fontSizePx;
      if (ratio >= 1.5) continue;
      inst.push({
        selector: t.selector,
        rect: t.rect,
        excerpt: short(t.text),
        badness: 1.5 - ratio,
        severity: ratio < 1.25 ? "moderate" : "minor",
        value: ratio,
        confidence: 0.7,
        measurements: [{ name: "Line height ÷ font size", value: ratio, threshold: 1.5, unit: "×", direction: "min" }],
      });
    }
    return grouped(this.meta, inst, (w, n) => ({
      title: { en: n > 1 ? `${n} paragraphs have tight line spacing` : "Paragraph has tight line spacing", ja: n > 1 ? `${n}か所の段落で行間が狭い` : "段落の行間が狭い" },
      description: { en: `Line height is ${r1(w.value!)}× the font size.`, ja: `行の高さが文字サイズの ${r1(w.value!)} 倍です。` },
      fix: { en: "Set line-height to at least 1.5 (1.7 is comfortable for Japanese).", ja: "line-height を1.5以上にしてください（日本語は1.7程度が読みやすい）。" },
    }));
  },
};

export const VISION_RULES: Rule[] = [textLegibility, textSize, cjkTextSize, contrastMinimum, zoomBlocked, lineHeight];
