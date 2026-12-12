/** Standards references used by rules. URLs verified 2026-12-12 (see
 * research/guidelines.md). JIS X 8341-3:2016 equals WCAG 2.0, so WCAG 2.0
 * criteria also carry a JIS reference; 2.1/2.2-only criteria do not. */
import type { StandardRef } from "./types.ts";

const U = "https://www.w3.org/WAI/WCAG22/Understanding/";
const JIS = "https://waic.jp/docs/jis2016/understanding/201604/";

function wcag(clause: string, title: string, slug: string, level: "A" | "AA" | "AAA", strict: boolean): StandardRef {
  return { standard: "WCAG 2.2", clause, title, url: U + slug, level, strictFailure: strict };
}
function jis(clause: string, title: string, slug: string, level: "A" | "AA" | "AAA", strict: boolean): StandardRef {
  return { standard: "JIS X 8341-3:2016", clause, title, url: `${JIS}${slug}.html`, level, strictFailure: strict };
}

export const STD = {
  contrastMin: (strict: boolean) => [
    wcag("1.4.3", "Contrast (Minimum)", "contrast-minimum", "AA", strict),
    jis("1.4.3", "コントラスト（最低限レベル）", "visual-audio-contrast-contrast", "AA", strict),
  ],
  contrastEnhanced: () => [wcag("1.4.6", "Contrast (Enhanced)", "contrast-enhanced", "AAA", false)],
  nonTextContrast: (strict: boolean) => [wcag("1.4.11", "Non-text Contrast", "non-text-contrast", "AA", strict)],
  resize: (strict: boolean) => [wcag("1.4.4", "Resize Text", "resize-text", "AA", strict), jis("1.4.4", "テキストのサイズ変更", "visual-audio-contrast-scale", "AA", strict)],
  textSpacing: () => [wcag("1.4.12", "Text Spacing", "text-spacing", "AA", false)],
  visualPresentation: () => [wcag("1.4.8", "Visual Presentation", "visual-presentation", "AAA", false)],
  useOfColor: (strict: boolean) => [wcag("1.4.1", "Use of Color", "use-of-color", "A", strict), jis("1.4.1", "色の使用", "visual-audio-contrast-without-color", "A", strict)],
  targetMin: (strict: boolean) => [wcag("2.5.8", "Target Size (Minimum)", "target-size-minimum", "AA", strict)],
  targetEnhanced: () => [wcag("2.5.5", "Target Size (Enhanced)", "target-size-enhanced", "AAA", false)],
  dragging: (strict: boolean) => [wcag("2.5.7", "Dragging Movements", "dragging-movements", "AA", strict)],
  pointerGestures: (strict: boolean) => [wcag("2.5.1", "Pointer Gestures", "pointer-gestures", "A", strict)],
  hoverFocus: () => [wcag("1.4.13", "Content on Hover or Focus", "content-on-hover-or-focus", "AA", false)],
  timing: (strict: boolean) => [
    wcag("2.2.1", "Timing Adjustable", "timing-adjustable", "A", strict),
    jis("2.2.1", "タイミング調整可能", "time-limits-required-behaviors", "A", strict),
  ],
  pauseStopHide: (strict: boolean) => [
    wcag("2.2.2", "Pause, Stop, Hide", "pause-stop-hide", "A", strict),
    jis("2.2.2", "一時停止、停止及び非表示", "time-limits-pause", "A", strict),
  ],
  captions: (strict: boolean) => [
    wcag("1.2.2", "Captions (Prerecorded)", "captions-prerecorded", "A", strict),
    jis("1.2.2", "キャプション（収録済み）", "media-equiv-captions", "A", strict),
  ],
  audioControl: (strict: boolean) => [wcag("1.4.2", "Audio Control", "audio-control", "A", strict), jis("1.4.2", "音声の制御", "visual-audio-contrast-dis-audio", "A", strict)],
  labels: (strict: boolean) => [wcag("3.3.2", "Labels or Instructions", "labels-or-instructions", "A", strict), jis("3.3.2", "ラベル又は説明", "minimize-error-cues", "A", strict)],
  nameRoleValue: (strict: boolean) => [wcag("4.1.2", "Name, Role, Value", "name-role-value", "A", strict)],
  readingLevel: () => [wcag("3.1.5", "Reading Level", "reading-level", "AAA", false)],
  unusualWords: () => [wcag("3.1.3", "Unusual Words", "unusual-words", "AAA", false)],
};
