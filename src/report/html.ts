/**
 * The HTML report.
 *
 * Design rules (we dogfood them — the report itself must pass the 85-year-old
 * profile):
 *   - body text 20 px, nothing smaller than 1 rem, line height ≥ 1.6 (≥ 1.8
 *     for Japanese), prose ≤ 34 rem wide (≈ 68 Latin or 34 Japanese
 *     characters per line);
 *   - text contrast ≥ 7:1, every control ≥ 48×48 px with a visible text label;
 *   - no hover-only content, no drag gestures, no timed content, no motion;
 *   - reflows to 320 CSS px (400 % zoom) without sideways scrolling;
 *   - colour is never the only signal (severity uses words and shapes too;
 *     pressed buttons show a check mark and survive forced colours);
 *   - bilingual: every sentence exists in English and Japanese, switched by
 *     two large buttons. Every piece of text carries the right `lang`, so a
 *     screen reader uses the right voice. The choice is remembered only in
 *     the URL (`?lang=ja`; no cookies, no storage: local-first and private);
 *   - plain words first; technical evidence for developers sits behind one
 *     "Technical details" disclosure per finding.
 */
import { DEVICE_LABEL, DOMAIN_LABEL, NOT_TESTED_REASON, SEV_LABEL, SEV_SHAPE } from "../audit/labels.ts";
import type { AuditResultJson } from "../audit/result.ts";
import { DOMAINS, score } from "../audit/score.ts";
import { isCjkText, isJapaneseText } from "../audit/text.ts";
import type { Domain, Finding, L10n, Measurement, Severity } from "../audit/types.ts";
import { CITATIONS } from "../science/citations.ts";
import { TIERS, tierFor, worstSeverity } from "./badge.ts";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
/** Escape, then show `code` spans from rule text as <code>. */
const rich = (s: string) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");

/** Render a bilingual pair as two spans; CSS shows the active language. */
const t = (l: L10n) => `<span class="i18n" lang="en">${esc(l.en)}</span><span class="i18n" lang="ja">${esc(l.ja)}</span>`;
const tr = (l: L10n) => `<span class="i18n" lang="en">${rich(l.en)}</span><span class="i18n" lang="ja">${rich(l.ja)}</span>`;
const T = (en: string, ja: string) => t({ en, ja });
/** An attribute that follows the language switch (alt, aria-label). */
const attr = (name: string, l: L10n, lang: "en" | "ja") => `${name}="${esc(l[lang])}" data-l10n="${name}" data-en="${esc(l.en)}" data-ja="${esc(l.ja)}"`;
/** Separator: a middle dot in English, a full-width slash in Japanese
 * (Japanese labels already contain 「・」). */
const SEP = T(" · ", "／");

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const article = (age: number) => ([8, 11, 18].includes(age) || (age >= 80 && age < 90) ? "an" : "a");

/** Cut text at a word boundary (or anywhere for CJK) and mark the cut. */
export function cut(s: string, n: number): string {
  const x = s.replace(/\s+/g, " ").trim();
  if ([...x].length <= n) return x;
  const chars = [...x].slice(0, n).join("");
  if (isCjkText(x)) return `${chars.replace(/[、。・\s]+$/u, "")}…`;
  const sp = chars.lastIndexOf(" ");
  return `${(sp > n * 0.5 ? chars.slice(0, sp) : chars).replace(/[\s,.;:–—-]+$/u, "")}…`;
}

/** The language of a piece of page text (excerpts, control names). */
function textLang(s: string, pageLang: string): string {
  if (isJapaneseText(s)) return "ja";
  if (isCjkText(s)) return /^(zh|ko)/i.test(pageLang) ? pageLang : "zh";
  return pageLang && !/^(ja|zh|ko)/i.test(pageLang) ? pageLang : "en";
}

/** Number without false precision: integers stay integers, small values get
 * at most two decimals, trailing zeros dropped. */
function num(v: number): string {
  if (!Number.isFinite(v)) return String(v);
  const a = Math.abs(v);
  return String(Number(a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : v.toFixed(2)));
}

const UNIT: Record<string, L10n> = {
  "%": { en: "%", ja: "%" },
  ":1": { en: ":1", ja: ":1" },
  "×": { en: "×", ja: "倍" },
  px: { en: " px", ja: "px" },
  mm: { en: " mm", ja: "mm" },
  ms: { en: " ms", ja: "ミリ秒" },
  s: { en: " s", ja: "秒" },
  chars: { en: " characters", ja: "字" },
  arcmin: { en: " arcmin", ja: "分（角度）" },
  logMAR: { en: " logMAR", ja: " logMAR" },
};
const withUnit = (v: number, unit: string): L10n => {
  const u = UNIT[unit] ?? { en: unit ? ` ${unit}` : "", ja: unit };
  return { en: `${num(v)}${u.en}`, ja: `${num(v)}${u.ja}` };
};
function needed(m: Measurement): L10n {
  if (m.informational) return { en: "—", ja: "—" };
  const v = withUnit(m.threshold, m.unit);
  return m.direction === "min" ? { en: `at least ${v.en}`, ja: `${v.ja}以上` } : { en: `at most ${v.en}`, ja: `${v.ja}以下` };
}

const DEVICE_SHORT: Record<string, L10n> = {
  desktop: { en: "a desktop monitor", ja: "デスクトップのモニター" },
  laptop: { en: "a laptop", ja: "ノートパソコン" },
  phone: { en: "a phone", ja: "スマートフォン" },
  tablet: { en: "a tablet", ja: "タブレット" },
};

/** What a weak domain means for the person, for the one-line verdict. Each
 * Japanese phrase ends in 〜たり so two can be joined. */
function domainPhrase(d: Domain, touch: boolean): L10n {
  switch (d) {
    case "vision":
      return { en: "struggle to read some of the text", ja: "文字を読みにくく感じたり" };
    case "motor":
      return touch
        ? { en: "miss or mis-tap buttons and links", ja: "ボタンやリンクを押し損ねたり" }
        : { en: "find some buttons and links hard to click", ja: "小さいボタンやリンクをクリックしにくく感じたり" };
    case "cognition":
      return { en: "find parts of the page confusing", ja: "ページの一部を分かりにくく感じたり" };
    case "hearing":
      return { en: "miss what videos or sounds say", ja: "動画や音声の内容を聞き逃したり" };
  }
}

/** Known warnings, translated; anything else is shown in English, tagged. */
function warningText(w: string): L10n | undefined {
  let m = /^Age (\d+) is beyond the range of some source data \(most end at 80–81\); those models are extrapolated\.$/.exec(w);
  if (m) return { en: w, ja: `${m[1]}歳は一部の元データの範囲（多くは80〜81歳まで）を超えるため、それらのモデルは外挿しています。` };
  m = /^Only the first (\d+) CSS px of a (\d+) px page were analysed visually\.$/.exec(w);
  if (m) return { en: w, ja: `高さ${m[2]}pxのページのうち、見え方を分析したのは最初の${m[1]}px（CSS px）だけです。` };
  if (w.startsWith("Screenshot mode:"))
    return { en: w, ja: "スクリーンショットモード：ページの構造が必要なルール（文字サイズ、ボタンの大きさ、ラベル、メディア）は実行していません。" };
  m = /^MP4 video not produced: (.*)$/.exec(w);
  if (m) return { en: w, ja: `MP4動画は作成できませんでした（${m[1]}）。` };
  return undefined;
}

/** Findings of one rule, shown as one card (they are split by severity only
 * for scoring). The first is the worst. */
interface Group {
  ruleId: string;
  findings: Finding[];
}

function groupByRule(findings: Finding[]): Group[] {
  const map = new Map<string, Group>();
  for (const f of findings) {
    const g = map.get(f.ruleId);
    if (g) g.findings.push(f);
    else map.set(f.ruleId, { ruleId: f.ruleId, findings: [f] });
  }
  return [...map.values()];
}

const SEV_WORD_PLURAL: Record<Severity, L10n> = {
  critical: { en: "critical", ja: "緊急" },
  serious: { en: "serious", ja: "重大" },
  moderate: { en: "moderate", ja: "中程度" },
  minor: { en: "minor", ja: "軽微" },
};

function placesLine(g: Group): string {
  const total = g.findings.reduce((s, f) => s + f.count, 0);
  if (g.findings.length > 1) {
    const en = g.findings.map((f) => `${f.count} ${SEV_WORD_PLURAL[f.severity].en}`).join(", ");
    const ja = g.findings.map((f) => `${SEV_WORD_PLURAL[f.severity].ja}${f.count}`).join("、");
    return T(`${total} places: ${en}`, `${total}か所（${ja}）`);
  }
  return total > 1 ? T(`${total} places`, `${total}か所`) : "";
}

function confidenceNote(c: number): string {
  if (c >= 0.8) return "";
  if (c >= 0.5) return `<p class="conf">${T("Likely, but not certain.", "可能性が高い問題です。")}</p>`;
  return `<p class="conf">${T("Rough check — please verify.", "目安です。実際に確認してください。")}</p>`;
}

function sevHeading(sev: Severity): string {
  return `<span class="sevw"><span aria-hidden="true">${SEV_SHAPE[sev]}</span> ${t({ en: `${SEV_LABEL[sev].en}:`, ja: `${SEV_LABEL[sev].ja}：` })}</span>`;
}

function findingCard(g: Group, r: AuditResultJson, idx: number, lang: "en" | "ja"): string {
  const f = g.findings[0]!;
  const crops = r.images.crops;
  const crop = crops[f.id];
  const q = (s: string) => `<q lang="${textLang(s, r.lang)}">${esc(s)}</q>`;
  const ex = f.excerpt ? cut(f.excerpt, 40) : "";
  const age = r.profile.age;
  const total = g.findings.reduce((s, x) => s + x.count, 0);
  const instances = g.findings.flatMap((x) => x.instances ?? []);
  const others = [
    ...new Set(
      instances
        .slice(1)
        .map((i) => i.excerpt?.trim())
        .filter((x): x is string => !!x && x !== f.excerpt),
    ),
  ];
  const shown = others.slice(0, 24);
  const also =
    total > 1 && shown.length
      ? `<p class="also"><strong>${T(`Also affected (${total - 1}):`, `ほかにも該当（${total - 1}か所）：`)}</strong> ${shown.map((s) => `<span lang="${textLang(s, r.lang)}">${esc(cut(s, 30))}</span>`).join(SEP)}${total - 1 > shown.length ? ` ${T("and more", "など")}` : ""}</p>`
      : "";
  const meas = f.measurements
    .map((m) => `<tr><th scope="row">${t(m.name)}</th><td class="nw">${t(withUnit(m.value, m.unit))}</td><td class="nw">${t(needed(m))}</td></tr>`)
    .join("");
  const stds = f.standards
    .map(
      (s) =>
        `<li><a href="${esc(s.url)}" lang="en">${esc(s.standard)} ${esc(s.clause)}</a> ${t(s.title)}${s.level ? ` (${s.level})` : ""}${s.strictFailure ? "" : ` ${T("— for reference (not a failure of this criterion)", "― 参考（この基準の不適合ではありません）")}`}</li>`,
    )
    .join("");
  const cites = f.citations
    .map((k) => CITATIONS[k])
    .filter((c) => c !== undefined)
    .map((c) => {
      const text = `${esc(c.short)}, ${esc(c.title)}`;
      return `<li lang="en">${c.url ? `<a href="${esc(c.url)}">${text}</a>` : text}${c.doi ? ` (doi:${esc(c.doi)})` : ""}</li>`;
    })
    .join("");
  const selectors = [...new Set([f.selector, ...instances.map((i) => i.selector)].filter((x): x is string => !!x))];
  const where = selectors.length
    ? `<p class="where"><strong>${T("Where (CSS selector):", "場所（CSS セレクター）：")}</strong></p><ul class="sel" lang="en">${selectors
        .slice(0, 25)
        .map((s) => `<li><code>${esc(s)}</code></li>`)
        .join("")}</ul>`
    : "";
  const what = ex ? { en: `Close-up of “${ex}”`, ja: `「${ex}」の拡大図` } : { en: "Close-up of the problem area", ja: "問題の箇所の拡大図" };
  const anchors = g.findings
    .slice(1)
    .map((x) => `<span id="f-${esc(x.id)}"></span>`)
    .join("");
  const domainAndCount = [t(DOMAIN_LABEL[f.domain]), placesLine(g)].filter(Boolean).join(SEP);
  return `<article class="finding sev-${f.severity}" id="f-${esc(f.id)}">${anchors}
<h3><span class="num">${idx}.</span> ${sevHeading(f.severity)} ${tr(f.title)}</h3>
<p class="sev">${domainAndCount}</p>
${confidenceNote(f.confidence)}${ex ? `<p class="excerpt">${q(ex)}</p>` : ""}
${
  crop
    ? `<div class="crops"><figure><a href="${esc(crop.you)}"><img src="${esc(crop.you)}" ${attr("alt", { en: `${what.en}, as designed`, ja: `${what.ja}（元の画面）` }, lang)} loading="lazy"></a><figcaption>${T("Original", "元の画面")}</figcaption></figure><figure><a href="${esc(crop.aged)}"><img src="${esc(crop.aged)}" ${attr("alt", { en: `${what.en}, simulated for age ${age}`, ja: `${what.ja}（${age}歳の見え方のシミュレーション）` }, lang)} loading="lazy"></a><figcaption>${T(`Age ${age}, simulated`, `${age}歳の見え方（シミュレーション）`)}</figcaption></figure></div>`
    : ""
}
<p>${tr(f.description)}</p>
<p class="fix"><strong>${T("How to fix: ", "直し方：")}</strong>${tr(f.fix)}</p>
${also}
<details class="tech"><summary>${T("Technical details for developers", "開発者向けの詳しい情報")}</summary>
${meas ? `<table class="meas"><caption>${T("Evidence", "根拠となる測定値")}</caption><thead><tr><th scope="col">${T("Measure", "項目")}</th><th scope="col">${T("Found", "実測")}</th><th scope="col">${T("Needed", "目安")}</th></tr></thead><tbody>${meas}</tbody></table>` : ""}
${where}
${stds ? `<h4>${T("Standards", "関連規格")}</h4><ul class="refs">${stds}</ul>` : ""}
${cites ? `<h4>${T("Sources", "参考文献")}</h4><ul class="refs">${cites}</ul>` : ""}
</details>
</article>`;
}

function scoreRing(value: number, color: string): string {
  const r = 70;
  const c = 2 * Math.PI * r;
  // Decorative: the tier line next to it states the score in words.
  return `<svg class="ring" viewBox="0 0 180 180" aria-hidden="true" focusable="false">
<circle cx="90" cy="90" r="${r}" fill="none" stroke="#d9dde3" stroke-width="18"/>
<circle cx="90" cy="90" r="${r}" fill="none" stroke="${color}" stroke-width="18" stroke-linecap="butt"
 stroke-dasharray="${((c * value) / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 90 90)"/>
<text x="90" y="100" text-anchor="middle" font-size="50" font-weight="700" fill="#14171a">${Math.round(value)}</text>
<text x="90" y="128" text-anchor="middle" font-size="16" fill="#3a4048">/ 100</text></svg>`;
}

/** The run's date and time, in the reader's words and the local time zone. */
const when = (iso: string): L10n => {
  const d = new Date(iso);
  const o: Intl.DateTimeFormatOptions = { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short" };
  try {
    return { en: d.toLocaleString("en-GB", o), ja: d.toLocaleString("ja-JP", o) };
  } catch {
    const s = `${d.toISOString().slice(0, 16).replace("T", " ")} UTC`;
    return { en: s, ja: s };
  }
};

export function renderHtml(results: AuditResultJson[], opts: { lang: "en" | "ja" }): string {
  const lang = opts.lang;
  const main = results[0]!;
  const age = main.profile.age;
  const touch = main.device.input === "touch";
  const dev = DEVICE_LABEL[main.device.id] ?? main.device.label;
  const devShort = DEVICE_SHORT[main.device.id] ?? { en: main.device.label.en, ja: main.device.label.ja };
  const worst = worstSeverity(main.findings);
  const tier = tierFor(main.score.overall, worst);
  const plainTier = tierFor(main.score.overall);
  const notTested = new Set(main.score.notTested ?? []);
  const tested = Object.fromEntries(DOMAINS.map((d) => [d, !notTested.has(d)])) as Record<Domain, boolean>;
  const groups = groupByRule(main.findings);
  const top = groups.slice(0, 5);
  const imgs = main.images;
  // Non-breaking hyphens keep "80‑year‑old" on one line.
  const anAge = { en: `${article(age)} ${age}\u2011year\u2011old`, ja: `${age}歳の方` };

  // --- One-line verdict (plain words, before the numbers) ---
  const weak = DOMAINS.filter((d) => tested[d] && main.findings.some((f) => f.domain === d && f.severity !== "minor") && main.score.byDomain[d] < 90)
    .sort((a, b) => main.score.byDomain[a] - main.score.byDomain[b])
    .slice(0, 2)
    .map((d) => domainPhrase(d, touch));
  let verdict: L10n;
  if (main.findings.length === 0)
    verdict = {
      en: `We found no problems for ${anAge.en} using this page on ${devShort.en}.`,
      ja: `${age}歳の方が${devShort.ja}でこのページを使う場合、問題は見つかりませんでした。`,
    };
  else if (weak.length === 0)
    verdict = {
      en: `${cap(anAge.en)} should manage this page; a few smaller problems remain.`,
      ja: `${age}歳の方でも、おおむね使えるページです。小さな問題がいくつか残っています。`,
    };
  else
    verdict = {
      en: `${cap(anAge.en)} would likely ${weak.map((w) => w.en).join(" and ")}. Start with the ${plural(top.length, "fix", "fixes")} below.`,
      ja: `${age}歳の方は、${weak.map((w) => w.ja).join("、")}することがあります。まず、下の${top.length}つの項目から直してください。`,
    };

  // --- Score explanation ---
  const bands = TIERS.map((x, i) => {
    const hi = i === 0 ? undefined : TIERS[i - 1]!.min - 1;
    return {
      en: i === 0 ? `${x.min} or more: ${x.name.en}` : x.min === 0 ? `under ${hi! + 1}: ${x.name.en}` : `${x.min}–${hi}: ${x.name.en}`,
      ja: i === 0 ? `${x.min}点以上：${x.name.ja}` : x.min === 0 ? `${hi! + 1}点未満：${x.name.ja}` : `${x.min}〜${hi}点：${x.name.ja}`,
    };
  });
  const capped = tier !== plainTier;
  const capNote: L10n | undefined = capped
    ? worst === "critical"
      ? { en: `Because of a critical problem, this page is rated no higher than “${tier.name.en}”.`, ja: `緊急の問題があるため、評価は「${tier.name.ja}」までです。` }
      : { en: `Because of a serious problem, this page is rated no higher than “${tier.name.en}”.`, ja: `重大な問題があるため、評価は「${tier.name.ja}」までです。` }
    : undefined;
  const explain: L10n = {
    en: `100 means we found no problems for ${anAge.en} using this page on ${devShort.en}. ${bands.map((b) => b.en).join(" · ")}. Serious problems lower the score more than small ones.`,
    ja: `100点は、${age}歳の方が${devShort.ja}でこのページを使うときに問題が見つからなかったことを表します。${bands.map((b) => b.ja).join("／")}。重大な問題ほど大きく減点されます。`,
  };
  const notTestedNote = notTested.size
    ? {
        en: ` Areas with nothing to check on this page (${[...notTested].map((d) => DOMAIN_LABEL[d].en).join(", ")}) are left out, and the other weights are scaled up.`,
        ja: `このページで確認対象のなかった分野（${[...notTested].map((d) => DOMAIN_LABEL[d].ja).join("、")}）は除き、残りの重みを比例して大きくしています。`,
      }
    : { en: "", ja: "" };
  const method: L10n = {
    en: `Each area (seeing, pointing and tapping, understanding, hearing) starts at 100. Every problem takes off points: critical 10, serious 5, moderate 2, minor 0.5, multiplied by how sure we are and by 1 + log₂ of the number of places it affects. The area score is 100 × exp(−points ÷ 25). The overall score is the weighted mean of the areas: seeing 35 %, pointing and tapping 30 %, understanding 25 %, hearing 10 %.${notTestedNote.en} The tier word is capped by the worst problem: any critical problem means at most “Needs work”, any serious problem at most “Mostly ready”.`,
    ja: `各分野（見え方、操作、分かりやすさ、聞こえ）は100点から始まります。問題ごとに、緊急10・重大5・中程度2・軽微0.5の点数に、確からしさと「1＋該当箇所数の2を底とする対数」を掛けて減点します。分野の点数は 100 × exp(−減点の合計 ÷ 25) です。全体の点数は、各分野の加重平均です（見え方35%、操作30%、分かりやすさ25%、聞こえ10%）。${notTestedNote.ja}評価の言葉は、最も重い問題で上限が決まります。緊急の問題が1つでもあれば「改善が必要」まで、重大な問題があれば「おおむね対応」までです。`,
  };

  const domainRows = DOMAINS.map((d) => {
    if (!tested[d]) return `<li class="nt"><span class="dl">${t(DOMAIN_LABEL[d])}</span><span class="dx">${t(NOT_TESTED_REASON[d])}</span></li>`;
    const s = main.score.byDomain[d];
    const n = groups.filter((g) => g.findings[0]!.domain === d).length;
    return `<li><span class="dl">${t(DOMAIN_LABEL[d])}</span><span class="bar" aria-hidden="true"><span style="width:${Math.max(2, s)}%;background:${tierFor(s).color}"></span></span><span class="dv">${Math.round(s)}</span><span class="dn">${T(plural(n, "issue", "issues"), `${n}件`)}</span></li>`;
  }).join("");

  // --- Simulation table ---
  const sim = main.simulation
    .map((s) => {
      const cites = s.citations
        .map((k) => CITATIONS[k])
        .filter((c) => c !== undefined)
        .map((c) => (c.url ? `<a href="${esc(c.url)}" lang="en">${esc(c.short)}</a>` : `<span lang="en">${esc(c.short)}</span>`))
        .join("; ");
      const value = typeof s.value === "string" ? `<span lang="en">${esc(s.value)}</span>` : t(s.value);
      const technical = s.technical ? `<br><span class="techv">${T("For experts: ", "専門家向け：")}<span lang="en">${esc(s.technical)}</span></span>` : "";
      return `<tr><th scope="row">${t(s.label)}</th><td>${value}${technical}</td><td class="src">${cites}</td></tr>`;
    })
    .join("");
  const defocus = main.simulation.find((s) => s.key === "defocus")?.value;
  const simSentence: L10n =
    defocus && typeof defocus !== "string"
      ? {
          en: `Simulated: a yellowed, cloudier lens, more glare, and ${defocus.en}. Real people vary.`,
          ja: `シミュレーションの内容：水晶体の黄ばみと濁り、まぶしさの増加、${defocus.ja}。実際の見え方には個人差があります。`,
        }
      : {
          en: "Simulated: a yellowed, cloudier lens and more glare. Real people vary.",
          ja: "シミュレーションの内容：水晶体の黄ばみと濁り、まぶしさの増加。実際の見え方には個人差があります。",
        };

  // --- "Fix these first", with the fix and the expected gain ---
  const topItems = top
    .map((g) => {
      const f = g.findings[0]!;
      const without = score(
        main.findings.filter((x) => x.ruleId !== g.ruleId),
        { tested },
      ).overall;
      const gain = Math.round(without - main.score.overall);
      const ex = f.excerpt ? ` <q lang="${textLang(f.excerpt, main.lang)}">${esc(cut(f.excerpt, 40))}</q>` : "";
      return `<li><a href="#f-${esc(f.id)}">${sevHeading(f.severity)} ${tr(f.title)}</a>${ex}<p class="tfix"><strong>${T("Fix: ", "直し方：")}</strong>${tr(f.fix)}${
        gain >= 1 ? ` ${T(`Fixing this raises the score by about ${gain}.`, `直すと、スコアが約${gain}点上がります。`)}` : ""
      }</p></li>`;
    })
    .join("");

  const otherProfiles =
    results.length > 1
      ? `<section aria-labelledby="oth-h"><h2 id="oth-h">${T("Other ages", "他の年齢")}</h2><ul class="others">${results
          .slice(1)
          .map((r) => {
            const tt = tierFor(r.score.overall, worstSeverity(r.findings));
            const n = groupByRule(r.findings).length;
            return `<li>${t(r.profile.label)}: <strong>${Math.round(r.score.overall)}</strong> / 100${SEP}${t(tt.name)} (${T(plural(n, "issue", "issues"), `${n}件`)})</li>`;
          })
          .join("")}</ul></section>`
      : "";

  const pageTitle = main.title || main.url;
  const docTitle: L10n = {
    en: `age-anything: ${pageTitle} — how well it works for ${anAge.en}`,
    ja: `age-anything：${pageTitle}（${age}歳の方にとっての使いやすさ）`,
  };
  const isWeb = /^https?:\/\//i.test(main.url);
  const urlHtml = isWeb ? `<a href="${esc(main.url)}">${esc(main.url)}</a>` : `<span lang="en">${esc(main.url)}</span>`;
  const stamp = when(main.generatedAt);
  const warnings = main.warnings
    .map((w) => {
      const l = warningText(w);
      return `<li>${l ? t(l) : `<span lang="en">${esc(w)}</span>`}</li>`;
    })
    .join("");
  const jsonForScript = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");

  return `<!doctype html>
<html lang="${lang}" data-lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="age-anything ${esc(main.tool.version)}">
<title>${esc(docTitle[lang])}</title>
<style>
:root{--fg:#14171a;--muted:#3a4048;--bg:#fdfdfc;--card:#fff;--line:#c4c9d0;--accent:#0a4a9c;--focus:#b35c00}
*{box-sizing:border-box}
html{font-size:20px;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font-family:system-ui,"Segoe UI",Roboto,"Helvetica Neue",Arial,"BIZ UDPGothic","Hiragino Sans","Noto Sans CJK JP",sans-serif;line-height:1.65;overflow-wrap:break-word}
/* Japanese first: a Universal Design face, then the platform Japanese fonts,
   so kana and kanji never fall back to a Chinese font. */
html[data-lang=ja] body,[lang=ja]{font-family:"BIZ UDPGothic","Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans CJK JP","Noto Sans JP",Meiryo,sans-serif}
html[data-lang=ja] body{line-height:1.85}
html[data-lang=en] .i18n[lang=ja],html[data-lang=ja] .i18n[lang=en]{display:none}
html[data-lang=ja] :is(h1,h2,h3,h4,.tier,.sev,button,summary){word-break:auto-phrase}
html[data-lang=ja] p{text-wrap:pretty;line-break:strict}
a{color:var(--accent);text-underline-offset:.18em}
:focus-visible{outline:4px solid var(--focus);outline-offset:3px}
.wrap{max-width:68rem;margin:0 auto;padding:1rem}
.top{display:flex;flex-wrap:wrap;gap:.8rem;align-items:center;justify-content:space-between;border-bottom:2px solid var(--line);padding-bottom:.8rem}
.brand{font-weight:800;font-size:1.1rem;margin:0}
.langs{display:flex;flex-wrap:wrap;gap:.5rem}
button{font:inherit;font-weight:700;min-height:52px;min-width:52px;padding:.4rem 1rem;border-radius:10px;border:2px solid var(--accent);background:#fff;color:var(--accent);cursor:pointer}
button[aria-pressed=true]{background:var(--accent);color:#fff}
button[aria-pressed=true]::before{content:"✓\\00a0";content:"✓\\00a0"/""}
@media (forced-colors:active){button[aria-pressed=true]{background:Highlight;color:HighlightText;forced-color-adjust:none}.bar{border:1px solid CanvasText}}
h1{font-size:1.75rem;line-height:1.3;margin:1rem 0 .4rem}
html[data-lang=ja] h1{line-height:1.4}
h2{font-size:1.45rem;line-height:1.35;margin:2.2rem 0 .8rem;padding-top:.6rem;border-top:2px solid var(--line)}
h3{font-size:1.2rem;margin:.2rem 0 .4rem;line-height:1.4}
h4{font-size:1rem;margin:.8rem 0 .2rem}
.verdict{font-size:1.2rem;font-weight:700;margin:.4rem 0 1rem}
p,.verdict,.explain,.fix,.tfix,.also,.note p,li{max-width:34rem}
.hero{display:grid;grid-template-columns:7rem minmax(0,1fr);grid-template-areas:"r h" "b b";gap:.6rem 1rem;align-items:center;margin:1rem 0}
.hero .ringbox{grid-area:r}.hero .shead{grid-area:h}.hero .sbody{grid-area:b}
@media (min-width:44rem){.hero{grid-template-columns:200px minmax(0,1fr);grid-template-areas:"r h" "r b";align-items:start}}
.ring{display:block;width:100%;max-width:200px;height:auto}
.hero h2{border:0;margin:0;padding:0;font-size:1.2rem}
.tier{font-size:1.4rem;font-weight:800;margin:.2rem 0 0}
.explain{margin:.4rem 0}
.domains{list-style:none;padding:0;margin:.6rem 0 0;max-width:40rem}
.domains li{display:grid;grid-template-columns:minmax(0,1fr) auto auto;grid-template-areas:"l v n" "b b b";gap:.15rem .6rem;align-items:center;margin:.5rem 0;max-width:none}
.dl{grid-area:l;font-weight:700}.dv{grid-area:v;font-weight:800;text-align:right}.dn{grid-area:n;color:var(--muted)}.dx{grid-area:x;color:var(--muted)}
.domains li.nt{grid-template-columns:minmax(0,1fr);grid-template-areas:"l" "x"}
@media (min-width:44rem){.domains li{grid-template-columns:minmax(8rem,12rem) minmax(0,1fr) 2.6rem auto;grid-template-areas:"l b v n"}.domains li.nt{grid-template-columns:minmax(8rem,12rem) minmax(0,1fr);grid-template-areas:"l x"}}
.bar{grid-area:b;display:block;height:18px;background:#e6e9ed;border-radius:9px;overflow:hidden}.bar span{display:block;height:100%}
details{margin:.6rem 0}
summary{cursor:pointer;font-weight:700;color:var(--accent);min-height:52px;display:flex;align-items:center;gap:.4rem;padding:.2rem 0}
.url{color:var(--muted)}
.url a{overflow-wrap:anywhere}
.compare .ctl{display:flex;flex-wrap:wrap;gap:.5rem;margin:.6rem 0}
.compare .views img{width:100%;height:auto;border:2px solid var(--line);border-radius:6px;display:block}
.compare .pair{display:grid;grid-template-columns:1fr 1fr;gap:.8rem}
.compare figure{margin:0}.compare figcaption,.crops figcaption{font-weight:700;margin-top:.3rem}
.compare[data-view=you] .aged,.compare[data-view=aged] .you{display:none}
.compare[data-view=you] .pair,.compare[data-view=aged] .pair{grid-template-columns:1fr}
@media (max-width:44rem){.compare .pair,.crops{grid-template-columns:1fr!important}}
.media-links{display:flex;flex-wrap:wrap;gap:.3rem 1rem;margin-top:.6rem}
/* Our own dogfooding (age 85, phone) flagged small link targets: every link
   that is not inside running text gets at least a 52 px tall tap area. */
.media-links a,.refs a,footer a,.src a,.url a,.caveat a{display:inline-flex;align-items:center;min-height:52px;padding:0 .2rem}
html[data-lang=en] q{quotes:"“" "”" "‘" "’"}html[data-lang=ja] q{quotes:"「" "」" "『" "』"}
.toplist{list-style:none;padding:0;counter-reset:top}
.toplist li{margin:.8rem 0;counter-increment:top;border:2px solid var(--line);border-radius:8px;padding:.3rem .8rem .6rem}
.toplist a{display:block;min-height:52px;padding:.4rem 0;font-weight:700;text-decoration-thickness:1px}
.toplist a::before{content:counter(top) ". ";color:var(--muted)}
.tfix{margin:.3rem 0 0}
.finding{background:var(--card);border:2px solid var(--line);border-left-width:10px;border-radius:10px;padding:1rem;margin:1rem 0}
.sev-critical{border-left-color:#b0161e}.sev-serious{border-left-color:#9a4a00}.sev-moderate{border-left-color:#5b6500}.sev-minor{border-left-color:#4a5560}
.sevw{white-space:nowrap}
.sev{margin:0;font-weight:700;color:var(--muted)}
.conf{margin:.3rem 0;font-style:italic;color:var(--muted)}
.num{color:var(--muted)}
.excerpt{background:#f1f3f5;padding:.2rem .6rem;border-radius:6px;display:inline-block;margin:.3rem 0;max-width:100%;overflow-wrap:anywhere}
.crops{display:grid;grid-template-columns:1fr 1fr;gap:.8rem;margin:.6rem 0}
.crops figure{margin:0}.crops a{display:block}.crops img{width:100%;height:auto;border:1px solid var(--line);border-radius:4px;background:#fff;display:block}
.fix{background:#eef5ee;border-radius:8px;padding:.5rem .8rem}
code{font-size:1rem;overflow-wrap:anywhere}
.table-wrap{overflow-x:auto}
table{border-collapse:collapse;width:100%;margin:.6rem 0;font-size:1rem}
caption{text-align:left;font-weight:700}
th,td{border:1px solid var(--line);padding:.35rem .5rem;text-align:left;vertical-align:top}
thead th{background:#f1f3f5}
.nw{white-space:nowrap}
.sel{padding-left:1.2rem;margin:.2rem 0}
.refs{margin:.2rem 0;padding-left:1.2rem}
.techv{color:var(--muted)}
.note{background:#fff7e6;border:2px solid #e5c07b;border-radius:10px;padding:.8rem 1rem;margin-top:2rem}
.note h2{border:0;margin-top:0;padding-top:0}
footer{margin:3rem 0 2rem;color:var(--muted);border-top:2px solid var(--line);padding-top:1rem}
@media (max-width:30rem){.meas thead{display:none}.meas tr{display:block;border:1px solid var(--line);margin:.4rem 0}.meas th,.meas td{display:block;border:0}.meas td::before{font-weight:700}html[data-lang=en] .meas td:nth-of-type(1)::before{content:"Found: "}html[data-lang=en] .meas td:nth-of-type(2)::before{content:"Needed: "}html[data-lang=ja] .meas td:nth-of-type(1)::before{content:"実測："}html[data-lang=ja] .meas td:nth-of-type(2)::before{content:"目安："}}
@media print{.langs,.ctl{display:none}body{font-size:14pt}details{display:block}.finding{break-inside:avoid}}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
</style>
</head>
<body>
<div class="wrap">
<header class="top">
<p class="brand">age-anything</p>
<div class="langs" role="group" ${attr("aria-label", { en: "Language", ja: "言語" }, lang)}>
<button type="button" lang="en" data-set-lang="en" aria-pressed="${lang === "en"}">English</button>
<button type="button" lang="ja" data-set-lang="ja" aria-pressed="${lang === "ja"}">日本語</button>
</div>
</header>
<main id="main">
<h1>${T(`How well this page works for ${anAge.en}`, `${age}歳の方にとっての、このページの使いやすさ`)}</h1>
<p class="verdict">${t(verdict)}</p>

<section class="hero" aria-labelledby="score-h">
<div class="ringbox">${scoreRing(main.score.overall, tier.color)}</div>
<div class="shead">
<h2 id="score-h">${T("Age-Readiness score", "高齢者対応度（スコア）")}</h2>
<p class="tier">${t(tier.name)}${T(" — ", "：")}${T(`${Math.round(main.score.overall)} / 100`, `100点中${Math.round(main.score.overall)}点`)}</p>
</div>
<div class="sbody">
<p class="explain">${t(explain)}${capNote ? ` ${t(capNote)}` : ""}</p>
<p class="caveat">${T("The score is a guide, not a measurement of real people.", "スコアは目安です。")} <a href="#lim-h">${T("Read more", "くわしくは「ご注意」へ")}</a></p>
<ul class="domains">${domainRows}</ul>
<details><summary>${T("How the score is calculated", "スコアの計算方法")}</summary><p>${t(method)}</p></details>
</div>
</section>
<p class="url"><span lang="${textLang(main.title, main.lang)}">${esc(main.title)}</span>${main.title ? " — " : ""}${urlHtml}<br>${t(dev)}${SEP}${t(stamp)}</p>

<section class="compare" data-view="both" aria-labelledby="cmp-h">
<h2 id="cmp-h">${T("See the difference", "見え方の違い")}</h2>
<p>${t(simSentence)}</p>
<div class="ctl" role="group" ${attr("aria-label", { en: "View", ja: "表示の切り替え" }, lang)}>
<button type="button" data-view="both" aria-pressed="true">${T("Both", "並べて表示")}</button>
<button type="button" data-view="you" aria-pressed="false">${T("Original only", "元の画面だけ")}</button>
<button type="button" data-view="aged" aria-pressed="false">${T(`Age ${age} (simulated) only`, `${age}歳の見え方だけ`)}</button>
</div>
<div class="views"><div class="pair">
${imgs.viewportYou ? `<figure class="you"><a href="${esc(imgs.viewportYou)}"><img src="${esc(imgs.viewportYou)}" ${attr("alt", { en: "Screenshot of the first screen, as designed", ja: "元の画面のスクリーンショット" }, lang)}></a><figcaption>${T("Original", "元の画面")}</figcaption></figure>` : ""}
${imgs.viewportAged ? `<figure class="aged"><a href="${esc(imgs.viewportAged)}"><img src="${esc(imgs.viewportAged)}" ${attr("alt", { en: `The same screen as ${anAge.en} might see it (simulated)`, ja: `${age}歳の見え方のシミュレーション` }, lang)}></a><figcaption>${T(`Age ${age}, simulated`, `${age}歳の見え方（シミュレーション）`)}</figcaption></figure>` : ""}
</div></div>
<p class="media-links">${imgs.fullAged ? `<a href="${esc(imgs.fullAged)}">${T("Whole page, simulated (PNG)", "ページ全体のシミュレーション（PNG）")}</a>` : ""}${imgs.sideBySide ? `<a href="${esc(imgs.sideBySide)}">${T("Side-by-side image", "比較画像")}</a>` : ""}${imgs.gif ? `<a href="${esc(imgs.gif)}">${T("Animated GIF", "アニメーションGIF")}</a>` : ""}${imgs.mp4 ? `<a href="${esc(imgs.mp4)}">${T("Video (MP4)", "動画（MP4）")}</a>` : ""}</p>
</section>

<section aria-labelledby="top-h">
<h2 id="top-h">${T("Fix these first", "まず直したいところ")}</h2>
${top.length ? `<ol class="toplist">${topItems}</ol>` : `<p>${T(`No problems found for ${anAge.en} on ${devShort.en}.`, `${age}歳・${devShort.ja}の条件では、問題は見つかりませんでした。`)}</p>`}
</section>

${otherProfiles}

<section aria-labelledby="all-h">
<h2 id="all-h">${T(`All findings (${groups.length})`, `すべての指摘（${groups.length}件）`)}</h2>
${groups.map((g, i) => findingCard(g, main, i + 1, lang)).join("\n")}
</section>

<section aria-labelledby="sim-h">
<h2 id="sim-h">${T("What we simulated", "シミュレーションの内容")}</h2>
<div class="table-wrap"><table><thead><tr><th scope="col">${T("Factor", "条件")}</th><th scope="col">${T("Value used", "使用した値")}</th><th scope="col">${T("Source", "出典")}</th></tr></thead><tbody>${sim}</tbody></table></div>
<p>${T("Every value and its source is documented in SCIENCE.md in the age-anything repository.", "すべての値と出典は、age-anything リポジトリの SCIENCE.md に記載しています。")}</p>
</section>

<section class="note" aria-labelledby="lim-h">
<h2 id="lim-h">${T("Please read", "ご注意")}</h2>
<p>${T(
    "This is a design and research tool, not a medical device. It simulates typical age-related changes using published population data; real people vary widely, and no simulation replaces testing with older adults. The score is a heuristic summary for prioritising work.",
    "これはデザインと研究のためのツールであり、医療機器ではありません。公開された集団データに基づいて加齢による典型的な変化をシミュレーションしています。実際の見え方や操作には大きな個人差があり、高齢の方との実際のテストの代わりにはなりません。スコアは作業の優先順位づけのための目安です。",
  )}</p>
${warnings ? `<ul>${warnings}</ul>` : ""}
</section>
</main>
<footer>age-anything <span lang="en">${esc(main.tool.version)}</span>${SEP}${T("This report was made on your computer. Nothing was uploaded.", "このレポートは、お使いのコンピューターの中で作成しました。データは外部に送信していません。")}${SEP}<a href="https://github.com/TateLyman/age-anything" lang="en">github.com/TateLyman/age-anything</a></footer>
</div>
<script>
(function(){
  var root=document.documentElement;
  var titles=${jsonForScript(docTitle)};
  function setLang(l,save){
    root.dataset.lang=l;root.lang=l;document.title=titles[l];
    document.querySelectorAll('[data-set-lang]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.setLang===l));});
    document.querySelectorAll('[data-l10n]').forEach(function(e){e.setAttribute(e.dataset.l10n,e.dataset[l]);});
    if(save===false||!history.replaceState)return;
    var h=(location.hash==='#ja'||location.hash==='#en')?'':location.hash;
    try{history.replaceState(null,'','?lang='+l+h);}catch(e){try{history.replaceState(null,'','#'+l);}catch(e2){}}
  }
  document.querySelectorAll('[data-set-lang]').forEach(function(b){b.addEventListener('click',function(){setLang(b.dataset.setLang);});});
  var q=null;try{q=new URLSearchParams(location.search).get('lang');}catch(e){}
  if(q==='ja'||q==='en')setLang(q,false);
  else if(location.hash==='#ja'||location.hash==='#en')setLang(location.hash.slice(1));
  var cmp=document.querySelector('.compare');
  if(cmp)cmp.querySelectorAll('button[data-view]').forEach(function(b){b.addEventListener('click',function(){cmp.dataset.view=b.dataset.view;cmp.querySelectorAll('button[data-view]').forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});});});
})();
</script>
</body>
</html>`;
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
