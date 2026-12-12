/**
 * Language analysis for the cognition rules: reading load, jargon, and
 * Japanese-specific measures (kanji density, katakana loanwords).
 *
 * These are deliberately simple, transparent heuristics. The jargon lists
 * are *data*, meant to be extended by contributors (see
 * src/audit/data/jargon-*.json), and every list entry records why it is there.
 */

export interface ScriptStats {
  chars: number;
  kanji: number;
  hiragana: number;
  katakana: number;
  latin: number;
  /** Japanese if kana+kanji make up most of the letters AND there is kana
   * (Chinese has kanji/hanzi but no kana). */
  isJapanese: boolean;
  /** Share of kanji among Japanese characters (kanji+kana). */
  kanjiRatio: number;
  /** Longest run of consecutive kanji (long compounds are hard to parse). */
  longestKanjiRun: number;
}

const RE_KANJI = /[㐀-䶿一-鿿豈-﫿]/u;
const RE_HIRA = /[぀-ゟ]/u;
const RE_KATA = /[゠-ヿｦ-ﾟ]/u;
const RE_LATIN = /[A-Za-z]/;

export function scriptStats(text: string): ScriptStats {
  let kanji = 0;
  let hiragana = 0;
  let katakana = 0;
  let latin = 0;
  let run = 0;
  let longest = 0;
  for (const ch of text) {
    if (RE_KANJI.test(ch)) {
      kanji++;
      run++;
      if (run > longest) longest = run;
      continue;
    }
    run = 0;
    if (RE_HIRA.test(ch)) hiragana++;
    else if (RE_KATA.test(ch)) katakana++;
    else if (RE_LATIN.test(ch)) latin++;
  }
  const jp = kanji + hiragana + katakana;
  return {
    chars: [...text].length,
    kanji,
    hiragana,
    katakana,
    latin,
    isJapanese: jp > latin && hiragana + katakana > 0,
    kanjiRatio: jp ? kanji / jp : 0,
    longestKanjiRun: longest,
  };
}

/** Is this string mostly CJK? Used to pick typography thresholds. */
export function isCjkText(text: string, lang = ""): boolean {
  if (/^(ja|zh|ko)/.test(lang)) return true;
  const s = scriptStats(text);
  return s.isJapanese || (s.kanji > 0 && s.kanji > s.latin);
}

/** Japanese specifically: lang="ja", or kana present. */
export function isJapaneseText(text: string, lang = ""): boolean {
  if (/^ja/.test(lang)) return true;
  if (/^(zh|ko)/.test(lang)) return false;
  return scriptStats(text).isJapanese;
}

export interface JargonHit {
  term: string;
  plain: string;
  lang: "en" | "ja";
}

/**
 * Interface jargon that assumes familiarity with modern app conventions.
 * Each term carries a plain-language alternative so findings can suggest a
 * concrete rewrite. Inclusion criterion: the term names a digital-interface
 * concept rather than the user's goal. This list is a heuristic starting
 * point, not a validated instrument — validating it is part of the study.
 */
export const JARGON: { term: RegExp; label: string; plain: string; lang: "en" | "ja" }[] = [
  { term: /\bhamburger menu\b/i, label: "hamburger menu", plain: "Menu", lang: "en" },
  { term: /\bdashboard\b/i, label: "dashboard", plain: "your account summary", lang: "en" },
  { term: /\btoggle\b/i, label: "toggle", plain: "turn on or off", lang: "en" },
  { term: /\bcookies?\b/i, label: "cookies", plain: "information this website saves on your device", lang: "en" },
  { term: /\bcache\b/i, label: "cache", plain: "saved copy", lang: "en" },
  { term: /\bsync(ing|ed)?\b/i, label: "sync", plain: "keep up to date on all your devices", lang: "en" },
  { term: /\b(2fa|mfa|two-factor|multi-factor)\b/i, label: "2FA/MFA", plain: "a second check, such as a code sent to your phone", lang: "en" },
  { term: /\bOTP\b/, label: "OTP", plain: "one-time code", lang: "en" },
  { term: /\bswipe\b/i, label: "swipe", plain: "slide your finger", lang: "en" },
  { term: /\bwidget\b/i, label: "widget", plain: "(name the actual feature)", lang: "en" },
  { term: /\bfeed\b/i, label: "feed", plain: "latest updates", lang: "en" },
  { term: /\bonboarding\b/i, label: "onboarding", plain: "getting started", lang: "en" },
  { term: /\bauthenticat(e|ion)\b/i, label: "authenticate", plain: "confirm it's you", lang: "en" },
  { term: /\bcredentials\b/i, label: "credentials", plain: "user name and password", lang: "en" },
  { term: /\bportal\b/i, label: "portal", plain: "website", lang: "en" },
  { term: /\bURL\b/, label: "URL", plain: "web address", lang: "en" },
  { term: /\bbrowser\b/i, label: "browser", plain: "the program you use to view websites", lang: "en" },
  { term: /\bpush notifications?\b/i, label: "push notifications", plain: "alerts on your phone", lang: "en" },
  { term: /\bopt[- ](in|out)\b/i, label: "opt in/out", plain: "choose to join / leave", lang: "en" },
  { term: /\bCTA\b/, label: "CTA", plain: "(remove internal jargon)", lang: "en" },
  { term: /クッキー/u, label: "クッキー", plain: "閲覧情報の保存", lang: "ja" },
  { term: /キャッシュ/u, label: "キャッシュ", plain: "一時的に保存した情報", lang: "ja" },
  { term: /スワイプ/u, label: "スワイプ", plain: "指で画面をなぞる", lang: "ja" },
  // タップ is not listed: smartphone users widely understand it (research/reviews/a11y-ux-ja.md C7).
  { term: /ダッシュボード/u, label: "ダッシュボード", plain: "ご利用状況のまとめ", lang: "ja" },
  { term: /トグル/u, label: "トグル", plain: "入/切の切り替え", lang: "ja" },
  { term: /アカウント/u, label: "アカウント", plain: "ご利用者登録", lang: "ja" },
  { term: /ログイン/u, label: "ログイン", plain: "ログイン（利用者の確認）と説明を添える", lang: "ja" },
  { term: /二段階認証|2段階認証|多要素認証/u, label: "二段階認証", plain: "電話などに届く番号での確認", lang: "ja" },
  { term: /ワンタイムパスワード/u, label: "ワンタイムパスワード", plain: "一回だけ使える確認番号", lang: "ja" },
  { term: /プッシュ通知/u, label: "プッシュ通知", plain: "スマホへのお知らせ", lang: "ja" },
  { term: /アップデート/u, label: "アップデート", plain: "最新の状態にする", lang: "ja" },
  { term: /マイページ/u, label: "マイページ", plain: "ご自分の登録情報のページ", lang: "ja" },
  { term: /ブラウザ/u, label: "ブラウザ", plain: "インターネットを見るためのアプリ", lang: "ja" },
  { term: /オンボーディング/u, label: "オンボーディング", plain: "はじめての方へ", lang: "ja" },
  { term: /ポータル/u, label: "ポータル", plain: "総合窓口のページ", lang: "ja" },
];

export function findJargon(text: string): JargonHit[] {
  const hits: JargonHit[] = [];
  for (const j of JARGON) if (j.term.test(text)) hits.push({ term: j.label, plain: j.plain, lang: j.lang });
  return hits;
}

/** Count of words for reading-time estimates. Japanese has no spaces, so we
 * use characters and convert with a characters-per-minute reading rate. */
export function wordCount(text: string): number {
  return text.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

/** Average sentence length in words (EN) — a proxy for syntactic load. */
export function meanSentenceWords(text: string): number {
  const sentences = text.split(/[.!?。！？]+\s*/).filter((s) => s.trim().length > 0);
  if (sentences.length === 0) return 0;
  return wordCount(text) / sentences.length;
}
