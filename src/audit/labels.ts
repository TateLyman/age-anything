/**
 * Words shared by every output (HTML report, summary.md, terminal), so the
 * same thing is called the same everywhere, in both languages.
 */
import type { Domain, L10n, Severity } from "./types.ts";

export const SEV_LABEL: Record<Severity, L10n> = {
  critical: { en: "Critical", ja: "緊急" },
  serious: { en: "Serious", ja: "重大" },
  moderate: { en: "Moderate", ja: "中程度" },
  minor: { en: "Minor", ja: "軽微" },
};

/** Shapes make severity readable without colour: ▲ ◆ ● ○ */
export const SEV_SHAPE: Record<Severity, string> = { critical: "▲", serious: "◆", moderate: "●", minor: "○" };

export const DOMAIN_LABEL: Record<Domain, L10n> = {
  vision: { en: "Seeing", ja: "見え方" },
  motor: { en: "Pointing & tapping", ja: "操作（指・マウス）" },
  cognition: { en: "Understanding", ja: "分かりやすさ" },
  hearing: { en: "Hearing", ja: "聞こえ" },
};

/** Why a domain had nothing to check (see score.ts testedDomains). */
export const NOT_TESTED_REASON: Record<Domain, L10n> = {
  vision: { en: "Not checked: no text on this page", ja: "確認対象なし（文字がありません）" },
  motor: { en: "Not checked: no buttons or links on this page", ja: "確認対象なし（ボタンやリンクがありません）" },
  cognition: { en: "Not checked: no text or controls on this page", ja: "確認対象なし（文字やボタンがありません）" },
  hearing: { en: "Not checked: no audio or video on this page", ja: "確認対象なし（音声・動画がありません）" },
};

/** Device names as reports show them. The science profiles keep their own
 * short labels; these are the plainer, standard wording for readers. */
export const DEVICE_LABEL: Record<string, L10n> = {
  desktop: { en: '24" monitor at 60 cm', ja: "24インチのモニター（画面から60cm）" },
  laptop: { en: '14" laptop at 50 cm', ja: "14インチのノートパソコン（画面から50cm）" },
  phone: { en: "Phone held at 32 cm", ja: "スマートフォン（画面から32cm）" },
  tablet: { en: "Tablet at 40 cm", ja: "タブレット（画面から40cm）" },
};

/** "1 issue" / "2 issues". */
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
