/**
 * The HTML report.
 *
 * Design rules (we dogfood them — the report itself must pass the 85-year-old
 * profile):
 *   - body text 20 px, line height ≥ 1.6 (≥ 1.8 for Japanese), ≤ 70 characters
 *     per line;
 *   - text contrast ≥ 7:1, every control ≥ 48×48 px with a visible text label;
 *   - no hover-only content, no drag gestures, no timed content, no motion;
 *   - colour is never the only signal (severity uses words and shapes too);
 *   - bilingual: every sentence exists in English and Japanese, switched by
 *     two large buttons, and the choice is remembered only in the URL hash
 *     (no cookies, no storage — local-first and private).
 */
import type { AuditResultJson } from "../audit/result.ts";
import type { Domain, Finding, L10n, Severity } from "../audit/types.ts";
import { CITATIONS } from "../science/citations.ts";
import { tierFor, worstSeverity } from "./badge.ts";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Render a bilingual pair as two spans; CSS shows the active language. */
const t = (l: L10n) => `<span lang="en">${esc(l.en)}</span><span lang="ja">${esc(l.ja)}</span>`;
const T = (en: string, ja: string) => t({ en, ja });

const SEV_LABEL: Record<Severity, L10n> = {
  critical: { en: "Critical", ja: "致命的" },
  serious: { en: "Serious", ja: "重大" },
  moderate: { en: "Moderate", ja: "中程度" },
  minor: { en: "Minor", ja: "軽微" },
};
/** Shapes make severity readable without colour: ▲ ◆ ● ○ */
const SEV_SHAPE: Record<Severity, string> = { critical: "▲", serious: "◆", moderate: "●", minor: "○" };

const DOMAIN_LABEL: Record<Domain, L10n> = {
  vision: { en: "Seeing", ja: "見え方" },
  motor: { en: "Pointing & tapping", ja: "操作（指・マウス）" },
  cognition: { en: "Understanding", ja: "わかりやすさ" },
  hearing: { en: "Hearing", ja: "聞こえ" },
};

function scoreRing(score: number, tier: ReturnType<typeof tierFor>): string {
  const r = 70;
  const c = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 180 180" role="img" aria-label="Score ${Math.round(score)} / 100">
<circle cx="90" cy="90" r="${r}" fill="none" stroke="#d9dde3" stroke-width="18"/>
<circle cx="90" cy="90" r="${r}" fill="none" stroke="${tier.color}" stroke-width="18" stroke-linecap="butt"
 stroke-dasharray="${((c * score) / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 90 90)"/>
<text x="90" y="100" text-anchor="middle" font-size="50" font-weight="700" fill="#14171a">${Math.round(score)}</text>
<text x="90" y="128" text-anchor="middle" font-size="16" fill="#3a4048">/ 100</text></svg>`;
}

function findingCard(f: Finding, crops: AuditResultJson["images"]["crops"], profileLabel: L10n, idx: number): string {
  const crop = crops[f.id];
  const meas = f.measurements
    .map(
      (m) => `<tr><th scope="row">${esc(m.name)}</th><td>${fmt(m.value)} ${esc(m.unit)}</td><td>${m.direction === "min" ? "≥" : "≤"} ${fmt(m.threshold)} ${esc(m.unit)}</td></tr>`,
    )
    .join("");
  const stds = f.standards
    .map(
      (s) =>
        `<li><a href="${esc(s.url)}">${esc(s.standard)} ${esc(s.clause)}</a> ${esc(s.title)}${s.level ? ` (${s.level})` : ""}${s.strictFailure ? "" : ` — ${T("related guidance", "関連指針")}`}</li>`,
    )
    .join("");
  const cites = f.citations
    .map((k) => CITATIONS[k])
    .filter(Boolean)
    .map((c) => `<li>${esc(c!.short)}${c!.url ? ` — <a href="${esc(c!.url)}">${esc(c!.doi ? `doi:${c!.doi}` : "link")}</a>` : ""}</li>`)
    .join("");
  return `<article class="finding sev-${f.severity}" id="f-${esc(f.id)}">
<header><p class="sev"><span aria-hidden="true">${SEV_SHAPE[f.severity]}</span> ${t(SEV_LABEL[f.severity])} · ${t(DOMAIN_LABEL[f.domain])}${f.count > 1 ? ` · ${T(`${f.count} places`, `${f.count}か所`)}` : ""}</p>
<h3><span class="num">${idx}.</span> ${t(f.title)}</h3>
${f.excerpt ? `<p class="excerpt"><q>${esc(f.excerpt)}</q></p>` : ""}</header>
${crop ? `<div class="crops"><figure><img src="${esc(crop.you)}" alt="" loading="lazy"><figcaption>${T("You", "あなた")}</figcaption></figure><figure><img src="${esc(crop.aged)}" alt="" loading="lazy"><figcaption>${t(profileLabel)}</figcaption></figure></div>` : ""}
<p>${t(f.description)}</p>
<p class="fix"><strong>${T("How to fix:", "直し方：")}</strong> ${t(f.fix)}</p>
${meas ? `<table class="meas"><caption>${T("Evidence", "根拠となる測定値")}</caption><thead><tr><th scope="col">${T("Measure", "項目")}</th><th scope="col">${T("Found", "実測")}</th><th scope="col">${T("Needed", "目安")}</th></tr></thead><tbody>${meas}</tbody></table>` : ""}
${f.selector ? `<p class="where">${T("Where:", "場所：")} <code>${esc(f.selector)}</code></p>` : ""}
${stds ? `<p class="h">${T("Standards", "関連規格")}</p><ul class="refs">${stds}</ul>` : ""}
${cites ? `<p class="h">${T("Research", "研究")}</p><ul class="refs">${cites}</ul>` : ""}
</article>`;
}

function fmt(v: number): string {
  if (!Number.isFinite(v)) return String(v);
  const a = Math.abs(v);
  return a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : v.toFixed(2);
}

export function renderHtml(results: AuditResultJson[], opts: { lang: "en" | "ja" }): string {
  const main = results[0]!;
  const profileLabel = main.profile.label;
  const tier = tierFor(main.score.overall, worstSeverity(main.findings));
  const sorted = [...main.findings];
  const top = sorted.slice(0, 5);
  const imgs = main.images;
  const domains: Domain[] = ["vision", "motor", "cognition", "hearing"];
  const domainRows = domains
    .map((d) => {
      const s = main.score.byDomain[d];
      const n = main.findings.filter((f) => f.domain === d).length;
      return `<li><span class="dl">${t(DOMAIN_LABEL[d])}</span><span class="bar" aria-hidden="true"><span style="width:${Math.max(2, s)}%;background:${tierFor(s).color}"></span></span><span class="dv">${Math.round(s)}</span><span class="dn">${T(`${n} issues`, `${n}件`)}</span></li>`;
    })
    .join("");
  const sim = main.simulation
    .map((s) => {
      const cites = s.citations
        .map((k) => CITATIONS[k])
        .filter(Boolean)
        .map((c) => (c!.url ? `<a href="${esc(c!.url)}">${esc(c!.short)}</a>` : esc(c!.short)))
        .join("; ");
      return `<tr><th scope="row">${t(s.label)}</th><td>${esc(s.value)}</td><td class="src">${cites}</td></tr>`;
    })
    .join("");
  const otherProfiles =
    results.length > 1
      ? `<section><h2>${T("Other ages", "他の年齢")}</h2><ul class="others">${results
          .slice(1)
          .map((r) => `<li>${t(r.profile.label)}: <strong>${Math.round(r.score.overall)}</strong> / 100 (${T(`${r.findings.length} issues`, `${r.findings.length}件`)})</li>`)
          .join("")}</ul></section>`
      : "";

  return `<!doctype html>
<html lang="${opts.lang}" data-lang="${opts.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="age-anything ${esc(main.tool.version)}">
<title>age-anything: ${esc(main.title || main.url)} — ${esc(profileLabel.en)}</title>
<style>
:root{--fg:#14171a;--muted:#3a4048;--bg:#fdfdfc;--card:#fff;--line:#c4c9d0;--accent:#0a4a9c;--focus:#b35c00}
*{box-sizing:border-box}
html{font-size:20px;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font-family:system-ui,"Segoe UI",Roboto,"BIZ UDPGothic","Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif;line-height:1.65}
html[data-lang=ja] body{line-height:1.85}
html[data-lang=en] [lang=ja]:not(html),html[data-lang=ja] [lang=en]:not(html){display:none}
a{color:var(--accent);text-underline-offset:.18em}
:focus-visible{outline:4px solid var(--focus);outline-offset:3px}
.wrap{max-width:68rem;margin:0 auto;padding:1.2rem}
.top{display:flex;flex-wrap:wrap;gap:.8rem;align-items:center;justify-content:space-between;border-bottom:2px solid var(--line);padding-bottom:.8rem}
.brand{font-weight:800;font-size:1.1rem}
.langs{display:flex;gap:.5rem}
button{font:inherit;font-weight:700;min-height:52px;min-width:52px;padding:.4rem 1.1rem;border-radius:10px;border:2px solid var(--accent);background:#fff;color:var(--accent);cursor:pointer}
button[aria-pressed=true]{background:var(--accent);color:#fff}
h1{font-size:1.9rem;line-height:1.25;margin:1rem 0 .4rem}
h2{font-size:1.5rem;margin:2.2rem 0 .8rem;padding-top:.6rem;border-top:2px solid var(--line)}
h3{font-size:1.2rem;margin:.2rem 0 .4rem;line-height:1.35}
.url{color:var(--muted);word-break:break-all}
.hero{display:grid;grid-template-columns:minmax(180px,220px) 1fr;gap:1.4rem;align-items:center;margin:1.2rem 0}
@media (max-width:700px){.hero{grid-template-columns:1fr}}
.ring{width:100%;max-width:220px}
.tier{font-size:1.4rem;font-weight:800;margin:0}
.domains{list-style:none;padding:0;margin:.6rem 0 0}
.domains li{display:grid;grid-template-columns:minmax(9rem,13rem) 1fr 2.6rem 5rem;gap:.6rem;align-items:center;margin:.35rem 0}
.bar{height:18px;background:#e6e9ed;border-radius:9px;overflow:hidden}.bar span{display:block;height:100%}
.dv{font-weight:800;text-align:right}.dn{color:var(--muted)}
.compare .ctl{display:flex;flex-wrap:wrap;gap:.5rem;margin:.6rem 0}
.compare .views img{width:100%;height:auto;border:2px solid var(--line);border-radius:6px;display:block}
.compare .pair{display:grid;grid-template-columns:1fr 1fr;gap:.8rem}
.compare figure{margin:0}.compare figcaption,.crops figcaption{font-weight:700;margin-top:.3rem}
.compare[data-view=you] .aged,.compare[data-view=aged] .you{display:none}
.compare[data-view=you] .pair,.compare[data-view=aged] .pair{grid-template-columns:1fr}
.media-links{display:flex;flex-wrap:wrap;gap:.8rem;margin-top:.6rem}
/* Our own dogfooding (age 85, phone) flagged small link targets: every link
   that is not inside running text gets at least a 52 px tall tap area. */
.media-links a,.toplist a,.refs a,footer a,.url a{display:inline-flex;align-items:center;min-height:52px;padding:0 .2rem}
q{quotes:"“" "”" "‘" "’"}:lang(ja) q{quotes:"「" "」" "『" "』"}
.toplist{padding-left:1.4rem}.toplist li{margin:.4rem 0}
.finding{background:var(--card);border:2px solid var(--line);border-left-width:10px;border-radius:10px;padding:1rem 1.2rem;margin:1rem 0}
.sev-critical{border-left-color:#b0161e}.sev-serious{border-left-color:#9a4a00}.sev-moderate{border-left-color:#5b6500}.sev-minor{border-left-color:#4a5560}
.sev{margin:0;font-weight:700;color:var(--muted)}
.num{color:var(--muted)}
.excerpt{font-style:normal;background:#f1f3f5;padding:.2rem .6rem;border-radius:6px;display:inline-block;margin:.2rem 0;max-width:100%;overflow-wrap:anywhere}
.crops{display:grid;grid-template-columns:1fr 1fr;gap:.8rem;margin:.6rem 0}
.crops figure{margin:0}.crops img{width:100%;height:auto;border:1px solid var(--line);border-radius:4px;image-rendering:auto;background:#fff}
.fix{background:#eef5ee;border-radius:8px;padding:.5rem .8rem}
table{border-collapse:collapse;width:100%;margin:.6rem 0;font-size:.95rem}
caption{text-align:left;font-weight:700}
th,td{border:1px solid var(--line);padding:.35rem .55rem;text-align:left;vertical-align:top}
thead th{background:#f1f3f5}
.where code{overflow-wrap:anywhere;font-size:.85rem}
.h{font-weight:700;margin:.6rem 0 0}
.refs{margin:.2rem 0;padding-left:1.2rem;font-size:.92rem}
.src{font-size:.85rem}
.note{background:#fff7e6;border:2px solid #e5c07b;border-radius:10px;padding:.8rem 1rem}
footer{margin:3rem 0 2rem;color:var(--muted);font-size:.9rem;border-top:2px solid var(--line);padding-top:1rem}
@media print{.langs,.ctl{display:none}body{font-size:12pt}.finding{break-inside:avoid}}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
</style>
</head>
<body>
<div class="wrap">
<div class="top">
<p class="brand">age-anything</p>
<div class="langs" role="group" aria-label="Language / 言語">
<button type="button" data-set-lang="en" aria-pressed="${opts.lang === "en"}">English</button>
<button type="button" data-set-lang="ja" aria-pressed="${opts.lang === "ja"}">日本語</button>
</div>
</div>
<main id="main">
<h1>${T("How this page works for", "このページの使いやすさ：")} ${t(profileLabel)}</h1>
<p class="url">${esc(main.title)} — <a href="${esc(main.url)}">${esc(main.url)}</a><br>${t(main.device.label)} · ${new Date(main.generatedAt).toISOString().slice(0, 16).replace("T", " ")} UTC</p>

<section class="hero" aria-labelledby="score-h">
<div>${scoreRing(main.score.overall, tier)}</div>
<div>
<h2 id="score-h" style="border:0;margin:0;padding:0">${T("Age-Readiness score", "高齢者対応スコア")}</h2>
<p class="tier">${esc(tier.label)} — ${Math.round(main.score.overall)} / 100</p>
<ul class="domains">${domainRows}</ul>
</div>
</section>

<section class="compare" data-view="both" aria-labelledby="cmp-h">
<h2 id="cmp-h">${T("See the difference", "見え方の違い")}</h2>
<div class="ctl" role="group" aria-label="View">
<button type="button" data-view="both" aria-pressed="true">${T("Side by side", "並べて表示")}</button>
<button type="button" data-view="you" aria-pressed="false">${T("You", "あなた")}</button>
<button type="button" data-view="aged" aria-pressed="false">${t(profileLabel)}</button>
</div>
<div class="views"><div class="pair">
${imgs.viewportYou ? `<figure class="you"><img src="${esc(imgs.viewportYou)}" alt="${esc("Screenshot as rendered")}"><figcaption>${T("You", "あなた")}</figcaption></figure>` : ""}
${imgs.viewportAged ? `<figure class="aged"><img src="${esc(imgs.viewportAged)}" alt="${esc(`Simulated view: ${profileLabel.en}`)}"><figcaption>${t(profileLabel)} ${T("(simulated)", "（シミュレーション）")}</figcaption></figure>` : ""}
</div></div>
<p class="media-links">${imgs.fullAged ? `<a href="${esc(imgs.fullAged)}">${T("Whole page, simulated (PNG)", "ページ全体のシミュレーション（PNG）")}</a>` : ""}${imgs.sideBySide ? `<a href="${esc(imgs.sideBySide)}">${T("Side-by-side image", "比較画像")}</a>` : ""}${imgs.gif ? `<a href="${esc(imgs.gif)}">${T("Animated GIF", "アニメーションGIF")}</a>` : ""}${imgs.mp4 ? `<a href="${esc(imgs.mp4)}">${T("Video (MP4)", "動画（MP4）")}</a>` : ""}</p>
</section>

<section aria-labelledby="top-h">
<h2 id="top-h">${T("Fix these first", "まず直すべき点")}</h2>
${top.length ? `<ol class="toplist">${top.map((f) => `<li><a href="#f-${esc(f.id)}">${t(f.title)}</a>${f.excerpt ? ` — <q>${esc(f.excerpt.slice(0, 60))}</q>` : ""}</li>`).join("")}</ol>` : `<p>${T("No problems found for this profile.", "このプロファイルでは問題は見つかりませんでした。")}</p>`}
</section>

${otherProfiles}

<section aria-labelledby="all-h">
<h2 id="all-h">${T(`All findings (${main.findings.length})`, `すべての指摘（${main.findings.length}件）`)}</h2>
${sorted.map((f, i) => findingCard(f, imgs.crops, profileLabel, i + 1)).join("\n")}
</section>

<section aria-labelledby="sim-h">
<h2 id="sim-h">${T("What we simulated", "シミュレーションの内容")}</h2>
<table><thead><tr><th scope="col">${T("Factor", "要素")}</th><th scope="col">${T("Value used", "使用した値")}</th><th scope="col">${T("Source", "出典")}</th></tr></thead><tbody>${sim}</tbody></table>
<p>${T("Every value and its source is documented in SCIENCE.md in the age-anything repository.", "すべての値と出典は、age-anything リポジトリの SCIENCE.md に記載しています。")}</p>
</section>

<section class="note" aria-labelledby="lim-h">
<h2 id="lim-h" style="border:0;margin-top:0">${T("Please read", "ご注意")}</h2>
<p>${T(
    "This is a design and research tool, not a medical device. It simulates typical age-related changes using published population data; real people vary widely, and no simulation replaces testing with older adults. The score is a heuristic summary for prioritising work.",
    "これはデザインと研究のためのツールであり、医療機器ではありません。公開された集団データに基づいて加齢による典型的な変化をシミュレーションしています。実際の見え方や操作には大きな個人差があり、高齢の方との実際のテストの代わりにはなりません。スコアは作業の優先順位づけのための目安です。",
  )}</p>
${main.warnings.length ? `<ul>${main.warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}
</section>
</main>
<footer>age-anything ${esc(main.tool.version)} · ${T("Generated locally. Nothing was uploaded.", "ローカルで生成されました。データは送信されていません。")} · <a href="https://github.com/TateLyman/age-anything">github.com/TateLyman/age-anything</a></footer>
</div>
<script>
(function(){
  var root=document.documentElement;
  function setLang(l){root.dataset.lang=l;root.lang=l;document.querySelectorAll('[data-set-lang]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.setLang===l));});if(history.replaceState)history.replaceState(null,'','#'+l);}
  document.querySelectorAll('[data-set-lang]').forEach(function(b){b.addEventListener('click',function(){setLang(b.dataset.setLang);});});
  if(location.hash==='#ja'||location.hash==='#en')setLang(location.hash.slice(1));
  var cmp=document.querySelector('.compare');
  if(cmp)cmp.querySelectorAll('[data-view]').forEach(function(b){if(b===cmp)return;b.addEventListener('click',function(){cmp.dataset.view=b.dataset.view;cmp.querySelectorAll('button[data-view]').forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});});});
})();
</script>
</body>
</html>`;
}
