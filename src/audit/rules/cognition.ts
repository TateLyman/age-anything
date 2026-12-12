/**
 * Cognition rules: things that tax processing speed, working memory and
 * familiarity with app conventions. Most are well-established guideline
 * checks; a few are transparent heuristics (marked with lower confidence and
 * "minor" severity) whose usefulness the validation study will test.
 */
import type { Target } from "../../capture/facts.ts";
import { hickMs, ICON_INTERPRETATION, maxReadingWpm, slowingFactor, workingMemoryChunks } from "../../science/cognition.ts";
import { grouped, type Instance, pct, type Rule, r1, short, single } from "../context.ts";
import { STD } from "../standards.ts";
import { findJargon, scriptStats } from "../text.ts";
import type { Finding } from "../types.ts";
import { isControl } from "./motor.ts";

const label = (t: Target) => short(t.name || t.visibleText || t.selector, 50);

export const iconOnly: Rule = {
  meta: {
    id: "icon-only-controls",
    domain: "cognition",
    title: { en: "Icons without words", ja: "文字のないアイコン" },
    rationale: {
      en: "Older adults correctly interpreted unlabelled icons only 38% of the time (vs 52% for younger adults); with a text label this rose to 71% (Leung, McGrenere & Graf 2011).",
      ja: "文字ラベルのないアイコンを高齢の方が正しく理解できたのは38%（若い人は52%）でした。文字を添えると71%に上がりました（Leung, McGrenere & Graf 2011）。",
    },
    citations: ["leung2011"],
    standards: STD.labels(false),
    uses: ["cognition"],
  },
  run(ctx) {
    const inst: Instance[] = [];
    for (const t of ctx.facts.targets) {
      if (!t.iconOnly || !isControl(t) || t.rect.w * t.rect.h > 160 * 160) continue;
      const noName = !t.name.trim();
      inst.push({
        selector: t.selector,
        rect: t.rect,
        excerpt: t.name ? `[${label(t)}]` : `<${t.tag}>`,
        badness: noName ? 2 : 1,
        severity: noName ? "serious" : "moderate",
        value: noName ? 1 : 0,
        confidence: 0.85,
        measurements: [
          {
            name: { en: "Older adults who understand an icon without words", ja: "正しく理解できる高齢の方の割合（文字なしの場合）" },
            value: ICON_INTERPRETATION.olderUnlabelled * 100,
            threshold: ICON_INTERPRETATION.olderLabelled * 100,
            unit: "%",
            direction: "min",
          },
        ],
      });
    }
    return grouped(
      this.meta,
      inst,
      (w, n, sev) => ({
        title:
          sev === "serious"
            ? {
                en: n === 1 ? "1 icon button has no name at all" : `${n} icon buttons have no name at all`,
                ja: `読み上げ用の名前（アクセシブルな名前）がないアイコンボタンが${n}個`,
              }
            : {
                en: n === 1 ? "1 button is shown as an icon with no visible word" : `${n} buttons are shown as an icon with no visible word`,
                ja: `文字がなくアイコンだけのボタンが${n}個`,
              },
        description:
          sev === "serious"
            ? {
                en: "These buttons show only an icon and have no accessible name, so neither people nor screen readers can tell what they do.",
                ja: "アイコンだけで、読み上げ用の名前（アクセシブルな名前）もないため、利用者にもスクリーンリーダーにも、何をするボタンか分かりません。",
              }
            : {
                en: `Only about ${pct(ICON_INTERPRETATION.olderUnlabelled)} of older adults guess an unlabelled icon correctly. "${w.excerpt}" has a name for screen readers, but no visible word.`,
                ja: `文字のないアイコンを正しく推測できる高齢の方は約${pct(ICON_INTERPRETATION.olderUnlabelled)}です。「${w.excerpt}」には読み上げ用の名前（aria-label など）はありますが、画面に見える文字がありません。`,
              },
        fix: { en: "Show a short word next to or under the icon (e.g. “Menu”, “Search”).", ja: "アイコンの横か下に短い言葉を表示してください（例：「メニュー」「検索」）。" },
      }),
      { standards: (sev) => (sev === "serious" ? [...STD.nameRoleValue(true), ...STD.labels(false)] : STD.labels(false)) },
    );
  },
};

export const jargon: Rule = {
  meta: {
    id: "interface-jargon",
    domain: "cognition",
    title: { en: "Tech jargon", ja: "専門用語・カタカナ語" },
    rationale: {
      en: 'Words that name interface concepts ("toggle", "2FA", "キャッシュ") assume familiarity that many older adults lack. This is a transparent word list with plain alternatives, not a validated reading-level measure.',
      ja: "画面操作の概念を表す言葉（「トグル」「2FA」「キャッシュ」など）は、多くの高齢の方にはなじみがありません。これは言い換え候補つきの単語リストで、検証済みの読みやすさ指標ではありません。",
    },
    citations: ["nngSeniors2013"],
    standards: STD.unusualWords(),
    uses: ["cognition"],
  },
  run(ctx) {
    const seen = new Map<string, { plain: string; n: number; ex: string; sel: string; rect: Finding["rect"] }>();
    for (const t of ctx.facts.texts) {
      if (t.quoted) continue; // quoting someone else's words is not writing them
      for (const h of findJargon(t.text)) {
        const s = seen.get(h.term);
        if (s) s.n++;
        else seen.set(h.term, { plain: h.plain, n: 1, ex: short(t.text, 80), sel: t.selector, rect: t.rect });
      }
    }
    if (seen.size === 0) return [];
    const list = [...seen.entries()].sort((a, b) => b[1].n - a[1].n);
    const first = list[0]!;
    const terms = list.slice(0, 8).map(([k, v]) => `${k} → ${v.plain}`);
    return [
      single(this.meta, {
        severity: "minor",
        title: {
          en: `${seen.size} jargon ${seen.size === 1 ? "term" : "terms"}: ${list
            .slice(0, 4)
            .map(([k]) => k)
            .join(", ")}`,
          ja: `専門用語 ${seen.size}語：${list
            .slice(0, 4)
            .map(([k]) => k)
            .join("、")}`,
        },
        description: { en: `Suggested plain words: ${terms.join("; ")}.`, ja: `言い換えの候補：${terms.join("、")}` },
        fix: {
          en: "Use the user's words for what they want to do; explain unavoidable terms the first time.",
          ja: "利用者がしたいことを、利用者の言葉で書いてください。避けられない用語は最初に説明してください。",
        },
        selector: first[1].sel,
        rect: first[1].rect,
        excerpt: first[1].ex,
        measurements: [{ name: { en: "Different jargon terms", ja: "専門用語の種類" }, value: seen.size, threshold: 0, unit: "", direction: "max" }],
        count: list.reduce((s, [, v]) => s + v.n, 0),
        confidence: 0.5,
      }),
    ];
  },
};

export const autoMoving: Rule = {
  meta: {
    id: "auto-moving-content",
    domain: "cognition",
    title: { en: "Content moves by itself", ja: "内容が勝手に動く" },
    rationale: {
      en: "Auto-advancing carousels and animations pull attention and move content away before slower readers finish. WCAG success criterion 2.2.2 requires a way to pause anything that moves for more than 5 seconds.",
      ja: "自動で切り替わるカルーセルやアニメーションは注意をそらし、ゆっくり読む人が読み終える前に内容を動かしてしまいます。WCAG 達成基準 2.2.2 は、5秒より長く動くものを一時停止できることを求めています。",
    },
    citations: ["wcag22", "nngSeniors2013"],
    standards: STD.pauseStopHide(true),
    uses: ["cognition"],
  },
  run(ctx) {
    const out: Finding[] = [];
    const moving = ctx.facts.movingRegions.filter((m) => m.mutations >= 2);
    const noPause = moving.filter((m) => !m.hasPauseControl);
    if (noPause.length) {
      const w = noPause.sort((a, b) => b.rect.w * b.rect.h - a.rect.w * a.rect.h)[0]!;
      out.push(
        single(this.meta, {
          idSuffix: "carousel",
          severity: w.carouselLike ? "serious" : "moderate",
          title: {
            en: noPause.length === 1 ? "1 area changes on its own with no pause button" : `${noPause.length} areas change on their own with no pause button`,
            ja: `一時停止ボタンがなく、自動的に変わる箇所が${noPause.length}か所`,
          },
          description: {
            en: `At age ${ctx.age}, reading is roughly ${r1(slowingFactor(ctx.age, "lexical"))}× slower than at 30 (general-slowing estimate). Content that changes on its own may be gone before it is read.`,
            ja: `${ctx.age}歳では、読むのに30歳のおよそ${r1(slowingFactor(ctx.age, "lexical"))}倍の時間がかかります（全般的な処理速度の低下からの推定）。勝手に変わる内容は、読み終える前に消えてしまうことがあります。`,
          },
          fix: {
            en: "Don't auto-advance; if you must, add a visible pause button and stop on hover/focus.",
            ja: "自動で切り替えないでください。どうしても必要なら、見える一時停止ボタンを付け、マウスを乗せたりフォーカスしたりしたら止めてください。",
          },
          selector: w.selector,
          rect: w.rect,
          measurements: [
            { name: { en: "Changes seen while the page was recorded", ja: "記録中に見られた変化の回数" }, value: w.mutations, threshold: 0, unit: "", direction: "max" },
          ],
          count: noPause.length,
          confidence: w.carouselLike ? 0.8 : 0.55,
        }),
      );
    }
    if (ctx.facts.infiniteAnimations > 0) {
      out.push(
        single(this.meta, {
          idSuffix: "animation",
          severity: "minor",
          title: {
            en: ctx.facts.infiniteAnimations === 1 ? "1 animation loops forever" : `${ctx.facts.infiniteAnimations} animations loop forever`,
            ja: `止まらずに繰り返すアニメーションが${ctx.facts.infiniteAnimations}個`,
          },
          description: {
            en: "Endless motion competes for attention with the task. Check that it respects prefers-reduced-motion and can be stopped.",
            ja: "止まらない動きは、本来の作業から注意を奪います。prefers-reduced-motion に従い、止められるか確認してください。",
          },
          fix: { en: "Limit animations to a few cycles and honour prefers-reduced-motion.", ja: "アニメーションは数回で止め、prefers-reduced-motion に従ってください。" },
          measurements: [],
          count: ctx.facts.infiniteAnimations,
          confidence: 0.5,
        }),
      );
    }
    return out;
  },
};

export const timeLimit: Rule = {
  meta: {
    id: "time-limit",
    domain: "cognition",
    title: { en: "The page reloads or moves on by itself", ja: "ページが自動で再読み込み・移動する" },
    rationale: {
      en: "A meta refresh reloads or redirects the page after a fixed delay. Older adults take longer to read and act, so timed changes cut tasks off (WCAG success criterion 2.2.1).",
      ja: "meta refresh は一定時間後にページを再読み込み・移動させます。高齢の方は読んで操作するのに時間がかかるため、時間制限で作業が中断されます（WCAG 達成基準 2.2.1）。",
    },
    citations: ["wcag22"],
    standards: STD.timing(true),
    uses: ["cognition"],
  },
  run(ctx) {
    const s = ctx.facts.metaRefreshSeconds;
    if (s === null || s === 0) return [];
    return [
      single(this.meta, {
        severity: s < 120 ? "serious" : "moderate",
        title: this.meta.title,
        description: { en: `The page refreshes after ${s} s.`, ja: `${s}秒後にページが更新されます。` },
        fix: { en: "Remove the meta refresh, or let people turn it off or extend it.", ja: "meta refresh を削除するか、利用者が止めたり延長したりできるようにしてください。" },
        measurements: [{ name: { en: "Time until the page refreshes", ja: "更新までの時間" }, value: s, threshold: 72000, unit: "s", direction: "min" }],
        count: 1,
        confidence: 0.95,
      }),
    ];
  },
};

export const overlayOnLoad: Rule = {
  meta: {
    id: "overlay-on-load",
    domain: "cognition",
    title: { en: "A pop-up covers the page on arrival", ja: "開いたとたんにポップアップが画面を覆う" },
    rationale: {
      en: "Cookie walls, newsletter pop-ups and app banners interrupt before the person has oriented themselves, and their close buttons are often tiny. Older adults are more likely to abandon or to click the wrong option.",
      ja: "クッキー同意やメールマガジン登録のポップアップ、アプリ案内のバナーは、内容を把握する前に割り込み、閉じるボタンも小さいことが多いです。高齢の方は、途中でやめたり、違う選択肢を押したりしやすくなります。",
    },
    citations: ["nngSeniors2013"],
    standards: [],
    uses: ["cognition"],
  },
  run(ctx) {
    const big = ctx.facts.overlays.filter((o) => o.coverage > 0.3).sort((a, b) => b.coverage - a.coverage);
    if (!big.length) return [];
    const w = big[0]!;
    return [
      single(this.meta, {
        severity: w.coverage > 0.6 ? "serious" : "moderate",
        title: { en: `A pop-up covers ${pct(w.coverage)} of the screen on load`, ja: `読み込み時にポップアップが画面の${pct(w.coverage)}を覆う` },
        description: {
          en: `"${short(w.text, 90)}" appears over the content before the person can start their task.`,
          ja: `「${short(w.text, 90)}」が、作業を始める前に内容の上に表示されます。`,
        },
        fix: {
          en: "Avoid blocking pop-ups on arrival; if required (e.g. consent), use large, clearly worded buttons.",
          ja: "開いた直後に画面をふさぐポップアップは避けてください。同意など必要な場合は、大きく分かりやすい言葉のボタンにしてください。",
        },
        selector: w.selector,
        rect: w.rect,
        excerpt: short(w.text, 90),
        measurements: [{ name: { en: "Share of the screen covered", ja: "画面を覆う割合" }, value: w.coverage * 100, threshold: 30, unit: "%", direction: "max" }],
        count: big.length,
        confidence: 0.75,
      }),
    ];
  },
};

export const placeholderLabel: Rule = {
  meta: {
    id: "placeholder-as-label",
    domain: "cognition",
    title: { en: "Form fields labelled only by placeholder text", ja: "入力欄の説明がプレースホルダーだけ" },
    rationale: {
      en: "Placeholder text disappears as soon as you type, so people must remember what the field was for — a working-memory load — and it is usually light grey and hard to see.",
      ja: "プレースホルダーは入力を始めると消えるため、何の欄だったかを覚えておく必要があり（作業記憶の負担）、たいてい薄い灰色で見えにくいです。",
    },
    citations: ["wcag22", "cowan2001"],
    standards: STD.labels(true),
    uses: ["cognition"],
  },
  run(ctx) {
    const inst: Instance[] = [];
    for (const t of ctx.facts.targets) {
      if (t.tag !== "input" && t.tag !== "textarea") continue;
      if (t.hasLabel || !t.placeholder) continue;
      inst.push({ selector: t.selector, rect: t.rect, excerpt: short(t.placeholder, 50), badness: 1, severity: "moderate", confidence: 0.85, measurements: [] });
    }
    return grouped(this.meta, inst, (w, n) => ({
      title: {
        en: n > 1 ? `${n} fields have no visible label` : "A field has no visible label",
        ja: n > 1 ? `画面に表示された項目名（ラベル）がない入力欄が${n}個` : "入力欄に、画面に表示された項目名（ラベル）がない",
      },
      description: {
        en: `The only hint is the placeholder "${w.excerpt}", which vanishes when typing starts.`,
        ja: `手がかりはプレースホルダー「${w.excerpt}」だけで、入力を始めると消えてしまいます。`,
      },
      fix: {
        en: "Add a visible `<label>` above each field; keep placeholders for examples only.",
        ja: "各入力欄の上に、画面に見える `<label>` を付けてください。プレースホルダーは入力例だけに使ってください。",
      },
    }));
  },
};

/** Heuristic: how many distinct choices compete in the first screen. */
export const choiceOverload: Rule = {
  meta: {
    id: "choice-overload",
    domain: "cognition",
    title: { en: "Too many choices at once", ja: "一度に選択肢が多すぎる" },
    rationale: {
      en: "Choice time grows with the number of options (Hick–Hyman law), and the growth is steeper for older adults (Sleimen-Malkoun et al. 2013). Counts distinct controls in the first screen. Heuristic: the cut-off of 40 is a starting point for the validation study, not an established limit.",
      ja: "選ぶのにかかる時間は選択肢の数とともに増え（ヒック・ハイマンの法則）、高齢の方ではその増え方が急です（Sleimen-Malkoun ら 2013）。最初の画面のボタンやリンクの数を数えます。目安の40は検証研究の出発点で、確立した基準ではありません。",
    },
    citations: ["sleimenMalkoun2013a", "hale2011"],
    standards: [],
    uses: ["cognition"],
  },
  run(ctx) {
    const visible = ctx.facts.targets.filter((t) => t.inViewport && !t.disabled && t.rect.w > 0);
    const n = visible.length;
    if (n < 40) return [];
    const old = hickMs(n, ctx.age);
    const young = hickMs(n, 25);
    return [
      single(this.meta, {
        severity: "minor",
        title: { en: `${n} choices compete in the first screen`, ja: `最初の画面に${n}個の選択肢` },
        description: {
          en: `If each choice were equally likely, the Hick–Hyman model predicts about ${Math.round(old)} ms per decision at age ${ctx.age} vs ${Math.round(young)} ms at 25 — and with ~${workingMemoryChunks(ctx.age)} items held in mind, comparing options takes repeated scanning.`,
          ja: `どの選択肢も同じくらい選ばれると仮定すると、ヒック・ハイマンのモデルでは1回の判断に${ctx.age}歳で約${Math.round(old)}ms（25歳では${Math.round(young)}ms）かかります。一度に覚えておける項目は約${workingMemoryChunks(ctx.age)}個なので、比べるには何度も見直す必要があります。`,
        },
        fix: {
          en: "Lead with the 3–5 most common tasks; move the rest behind clearly named sections.",
          ja: "よく使われる3〜5個の手続き（操作）を先頭に置き、残りは分かりやすい名前の区分にまとめてください。",
        },
        measurements: [{ name: { en: "Buttons and links in the first screen", ja: "最初の画面のボタン・リンク数" }, value: n, threshold: 40, unit: "", direction: "max" }],
        count: n,
        confidence: 0.35,
      }),
    ];
  },
};

/** Japanese: long kanji compounds and heavy kanji density. Heuristic. */
export const kanjiDensity: Rule = {
  meta: {
    id: "ja-kanji-density",
    domain: "cognition",
    title: { en: "Dense kanji (Japanese)", ja: "漢字が多く詰まっている" },
    rationale: {
      en: "Long runs of kanji (e.g. 8+ characters) are hard to parse and, at small sizes, to see. Plain-Japanese (やさしい日本語) guidance recommends fewer kanji and furigana for hard readings. Heuristic thresholds; to be validated.",
      ja: "長く続く漢字（8文字以上など）は区切りが分かりにくく、小さい文字では見えにくくなります。「やさしい日本語」の考え方では、漢字を減らし、難しい読みにはふりがなを付けることが勧められます。目安の値は今後検証します。",
    },
    citations: ["digitalAgencyDS"],
    standards: STD.readingLevel(),
    uses: ["cognition"],
  },
  run(ctx) {
    const inst: Instance[] = [];
    for (const t of ctx.facts.texts) {
      if (t.quoted) continue;
      const s = scriptStats(t.text);
      if (!s.isJapanese || s.chars < 12) continue;
      if (s.longestKanjiRun < 8 && !(s.kanjiRatio > 0.6 && s.chars > 30)) continue;
      inst.push({
        selector: t.selector,
        rect: t.rect,
        excerpt: short(t.text, 40),
        badness: s.longestKanjiRun + s.kanjiRatio * 10,
        severity: "minor",
        value: s.longestKanjiRun,
        confidence: 0.4,
        measurements: [
          { name: { en: "Longest run of kanji", ja: "漢字が続く最大文字数" }, value: s.longestKanjiRun, threshold: 7, unit: "chars", direction: "max" },
          { name: { en: "Share of kanji", ja: "漢字の割合" }, value: s.kanjiRatio * 100, threshold: 60, unit: "%", direction: "max" },
        ],
      });
    }
    return grouped(this.meta, inst, (w, n) => ({
      title: { en: n === 1 ? "1 Japanese passage with dense kanji" : `${n} Japanese passages with dense kanji`, ja: `漢字が詰まった文が${n}か所` },
      description: { en: `"${w.excerpt}" has a run of ${w.value} kanji in a row.`, ja: `「${w.excerpt}」では漢字が${w.value}文字続いています。` },
      fix: {
        en: "Break long compounds with kana, use plainer words, and add furigana (`<ruby>`) for difficult readings.",
        ja: "長い熟語はかなを交えて区切り、やさしい言葉に言い換え、難しい読みには `<ruby>` でふりがなを付けてください。",
      },
    }));
  },
};

/** Reading-time estimate for the first screen (informational). */
export function readingTimeSeconds(chars: number, words: number, age: number, japanese: boolean): number {
  // Japanese: ~ 600 characters/min for young adults (commonly cited range
  // 400–600; ASSUMPTION), scaled by MNREAD's age ratio.
  const ratio = maxReadingWpm(25) / maxReadingWpm(age);
  return japanese ? (chars / 600) * 60 * ratio : (words / maxReadingWpm(age)) * 60;
}

export const COGNITION_RULES: Rule[] = [iconOnly, jargon, autoMoving, timeLimit, overlayOnLoad, placeholderLabel, choiceOverload, kanjiDensity];
