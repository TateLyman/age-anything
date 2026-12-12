/** A small but realistic audit result for report rendering tests. */
import type { AuditResultJson } from "../src/audit/result.ts";
import { score } from "../src/audit/score.ts";
import type { Finding } from "../src/audit/types.ts";

const base = { citations: ["kobayashi2011", "calabrese2016"], confidence: 0.9 };
export const FINDINGS: Finding[] = [
  {
    ...base,
    id: "target-miss-rate-critical",
    ruleId: "target-miss-rate",
    domain: "motor",
    severity: "critical",
    title: { en: "12 buttons and links are missed on up to 64% of taps", ja: "押し損ねやすいボタン・リンクが12個（最大64%で外れる）" },
    description: { en: 'A 80-year-old aiming at "Fri" misses it.', ja: "「Fri」を狙うと外れます。" },
    fix: { en: "Make the clickable area at least 52×52 CSS px.", ja: "押せる範囲を52×52px以上にしてください。" },
    selector: "nav.days > a:nth-child(5)",
    excerpt: "Fri",
    measurements: [
      { name: { en: "Predicted miss rate", ja: "外れる確率（予測）" }, value: 64.2, threshold: 5, unit: "%", direction: "max" },
      { name: { en: "Extra time", ja: "余分な時間" }, value: 412.3, threshold: 0, unit: "ms", direction: "max", informational: true },
    ],
    standards: [
      {
        standard: "WCAG 2.2",
        clause: "2.5.8",
        title: { en: "Target Size (Minimum)", ja: "ターゲットのサイズ (最低限)" },
        url: "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum",
        level: "AA",
        strictFailure: true,
      },
    ],
    count: 12,
    instances: ["Fri", "Mon", "Tue", "Wed", "Thu", "⌕", "☰", "⚙", "Book", "Full name", "Date of birth", "Phone"].map((e, i) => ({
      selector: `a:nth-child(${i + 1})`,
      rect: { x: 10 * i, y: 10, w: 20, h: 14 },
      excerpt: e,
    })),
  },
  {
    ...base,
    id: "target-miss-rate-serious",
    ruleId: "target-miss-rate",
    domain: "motor",
    severity: "serious",
    title: { en: "3 buttons and links are missed on up to 30% of taps", ja: "押し損ねやすいボタン・リンクが3個（最大30%で外れる）" },
    description: { en: "d", ja: "d" },
    fix: { en: "f", ja: "f" },
    measurements: [],
    standards: [],
    count: 3,
  },
  {
    ...base,
    id: "cjk-text-size-serious",
    ruleId: "cjk-text-size",
    domain: "vision",
    severity: "serious",
    title: { en: "Japanese text is too small", ja: "日本語の文字が小さすぎる" },
    description: { en: "This text is 12 px.", ja: "この文字は12pxです。" },
    fix: { en: "Add a visible `<label>` above each field.", ja: "画面に見える `<label>` を付けてください。" },
    selector: "p.notice-with-a-really-long-selector-name-that-must-wrap-somewhere > span.another-long-class-name",
    excerpt: "予約内容確認通知送信設定変更手続完了後に受付番号が表示されます。とても長い文章がここに続きます。",
    measurements: [{ name: { en: "Font size", ja: "文字サイズ" }, value: 12, threshold: 16, unit: "px", direction: "min" }],
    standards: [],
    count: 1,
    confidence: 0.4,
  },
];

export function fixtureResult(): AuditResultJson {
  return {
    schemaVersion: 1,
    tool: { name: "age-anything", version: "0.0.0-test" },
    url: "https://example.org/a/very/long/path/that/should/wrap/without/breaking/words/in/the/title/line?query=1",
    title: "Riverside Clinic — Book an appointment",
    lang: "en",
    generatedAt: "2026-12-12T20:00:00.000Z",
    profile: { id: "age-80", age: 80, label: { en: "Age 80", ja: "80歳" }, conditions: [] },
    device: { id: "phone", label: { en: "Phone held at 32 cm", ja: "スマートフォン（画面から32cm）" }, viewingDistanceCm: 32, input: "touch" },
    score: score(FINDINGS, { tested: { hearing: false } }),
    findings: FINDINGS,
    simulation: [
      {
        key: "defocus",
        label: { en: "Focus at this distance", ja: "この距離でのピントのずれ" },
        value: { en: "slight blur at 32 cm, with reading glasses", ja: "画面から32cmでわずかなぼやけ（老眼鏡をかけた状態）" },
        technical: "0.13 D → blur disk 1.1 arcmin",
        citations: ["hofstetter1950"],
      },
    ],
    images: { crops: {} },
    stats: { texts: 10, targets: 15, media: 0, pageHeightCss: 1000, truncated: false },
    timingsMs: {},
    warnings: ["Age 85 is beyond the range of some source data (most end at 80–81); those models are extrapolated.", "Something unexpected"],
  };
}
