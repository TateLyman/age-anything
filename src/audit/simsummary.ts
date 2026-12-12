/**
 * The "what we simulated" table shown in every report: each model's output
 * for this person and device, with its sources. This is how a reader can
 * check that the simulation is not a cartoon blur.
 *
 * Each row has a plain-language value in both languages, plus (where the
 * models speak their own units) a technical line for experts.
 */

import { criticalPrintSizeLogMAR, hickMs, maxReadingWpm, workingMemoryChunks, xHeightArcminFromLogMAR } from "../science/cognition.ts";
import type { DeviceProfile } from "../science/devices.ts";
import { fittsMs, touchLapse, touchSigmaMm } from "../science/motor.ts";
import { AMBIENT } from "../science/vision.ts";
import type { VisionSummary } from "../sim/pipeline.ts";
import { DEVICE_LABEL } from "./labels.ts";
import type { AgeProfile } from "./profiles.ts";
import type { SimSummaryItem } from "./result.ts";
import { readingTimeSeconds } from "./rules/cognition.ts";
import type { L10n } from "./types.ts";

const f = (v: number, d = 1) => v.toFixed(d);
const sec = (ms: number) => (ms / 1000).toFixed(2);

export function simulationSummary(profile: AgeProfile, device: DeviceProfile, v: VisionSummary, light: keyof typeof AMBIENT): SimSummaryItem[] {
  const items: SimSummaryItem[] = [];
  const add = (key: string, label: L10n, value: L10n, citations: string[], technical?: string) => items.push({ key, label, value, ...(technical ? { technical } : {}), citations });
  const cm = device.viewingDistanceCm;
  const dev = DEVICE_LABEL[device.id] ?? device.label;
  add("distance", { en: "Viewing distance", ja: "画面との距離" }, { en: `${cm} cm (${dev.en})`, ja: `${cm}cm（${dev.ja}）` }, device.sourceKeys);

  const glasses: L10n =
    profile.correction === "readers"
      ? { en: "reading glasses (+2.5 D, assumed)", ja: "老眼鏡（+2.5Dと仮定）" }
      : profile.correction === "progressive"
        ? { en: "progressive lenses (fully corrected)", ja: "遠近両用レンズ（完全に矯正）" }
        : { en: "none", ja: "なし" };
  add("correction", { en: "Glasses", ja: "眼鏡" }, glasses, []);

  const amb = AMBIENT[light];
  add(
    "light",
    { en: "Room light", ja: "周囲の明るさ" },
    {
      en: `${amb.label.en} (${amb.lux} lux): reflections on the screen add a glow of ${f(v.ambientVeilRel * 100)}% of white`,
      ja: `${amb.label.ja}（${amb.lux}ルクス）：画面への映り込みで、白の${f(v.ambientVeilRel * 100)}%分の明るさが全体に加わります`,
    },
    ["chen2018"],
  );
  add("pupil", { en: "Pupil size", ja: "瞳孔（ひとみ）の大きさ" }, { en: `${f(v.pupilMm, 1)} mm`, ja: `${f(v.pupilMm, 1)}mm` }, ["watsonYellott2012"], `${f(v.pupilMm, 2)} mm`);
  const lens = v.lensWhiteAttenuation.map((x) => `${Math.round(x * 100)}%`).join(" / ");
  add(
    "lens",
    { en: "Light reaching the retina, compared with age 25 (red / green / blue-sensitive cones)", ja: "網膜に届く光（25歳との比較。赤・緑・青に反応する視細胞）" },
    { en: lens, ja: lens },
    ["pokorny1987", "wernerSchefrin1993"],
    `L / M / S cone excitation: ${lens}`,
  );
  add(
    "straylight",
    { en: "Extra light scattered inside the eye (glare)", ja: "目の中で光が散る量の増加（まぶしさ）" },
    { en: `${f(v.straylightFraction * 100)}% of the light`, ja: `光の${f(v.straylightFraction * 100)}%` },
    ["cie146", "longhi2019"],
  );
  const withGlasses: L10n =
    profile.correction === "readers"
      ? { en: "with reading glasses", ja: "老眼鏡をかけた状態" }
      : profile.correction === "progressive"
        ? { en: "with progressive lenses", ja: "遠近両用レンズをかけた状態" }
        : { en: "without glasses", ja: "眼鏡なし" };
  const blur: L10n =
    v.defocusD < 0.05
      ? { en: "sharp", ja: "ピントが合っている" }
      : v.defocusD < 0.5
        ? { en: "slight blur", ja: "わずかなぼやけ" }
        : { en: "noticeable blur", ja: "はっきりしたぼやけ" };
  add(
    "defocus",
    { en: "Focus at this distance", ja: "この距離でのピントのずれ" },
    { en: `${blur.en} at ${cm} cm, ${withGlasses.en}`, ja: `画面から${cm}cmで${blur.ja}（${withGlasses.ja}）` },
    ["hofstetter1950", "anderson2014", "strasburger2018"],
    `${f(v.defocusD, 2)} D → blur disk ${f(v.blurArcmin)} arcmin`,
  );
  const bands = v.bandCpd.map((c, i) => ({ cpd: c, ratio: v.bandThresholdRatio[i] ?? 1 })).filter((_, i) => i < 5);
  if (bands.length) {
    const fine = bands.reduce((a, b) => (b.cpd > a.cpd ? b : a));
    const coarse = bands.reduce((a, b) => (b.cpd < a.cpd ? b : a));
    add(
      "csf",
      { en: "Extra contrast needed to see detail", ja: "薄い模様の見分けにくさ（細かさ別）" },
      {
        en: `fine detail needs ${f(fine.ratio)}× more contrast, large shapes ${f(coarse.ratio)}× more`,
        ja: `細かい部分は${f(fine.ratio)}倍、大きな形は${f(coarse.ratio)}倍のコントラストが必要`,
      },
      ["mantiukRamponi", "owsley1983", "peli1990"],
      bands.map((b) => `${f(b.cpd)} cpd ×${f(b.ratio)}`).join(", "),
    );
  }
  const by = f(v.colorThresholds.sOld / v.colorThresholds.sYoung);
  const rg = f(v.colorThresholds.lOld / v.colorThresholds.lYoung);
  add(
    "color",
    { en: "Telling colours apart (blue and yellow, red and green)", ja: "色の見分けにくさ（青と黄、赤と緑）" },
    {
      en: `colour differences must be ${by}× (blue–yellow) and ${rg}× (red–green) larger to be seen`,
      ja: `見分けるには、色の差が青と黄で${by}倍、赤と緑で${rg}倍必要`,
    },
    ["shinomori2016"],
  );
  const cps = criticalPrintSizeLogMAR(profile.age);
  const xh = xHeightArcminFromLogMAR(cps);
  const xhMm = cm * 10 * Math.tan(((xh / 60) * Math.PI) / 180);
  const xhPx = xhMm / device.mmPerCssPx;
  add(
    "cps",
    { en: "Smallest text read at full speed", ja: "すらすら読める最小の文字の大きさ" },
    {
      en: `lower-case letters at least ${f(xhPx)} px tall (about ${f(xhMm)} mm at ${cm} cm)`,
      ja: `英小文字「x」の高さで${f(xhPx)}px以上（画面から${cm}cmで約${f(xhMm)}mm）`,
    },
    ["calabrese2016"],
    `${f(cps, 2)} logMAR = ${f(xhMm, 2)} mm ≈ ${f(xhPx)} CSS px x-height`,
  );
  const wpm = Math.round(maxReadingWpm(profile.age));
  // Japanese: the same characters-per-minute assumption the reading-time
  // estimate uses (rules/cognition.ts readingTimeSeconds).
  const cpm = Math.round(600 / (readingTimeSeconds(600, 0, profile.age, true) / 60) / 10) * 10;
  add(
    "reading",
    { en: "Fastest reading speed", ja: "いちばん速く読める速さ" },
    { en: `${wpm} words/min`, ja: `1分あたり約${cpm}字（日本語。仮定に基づく推定）／英文では1分あたり${wpm}語` },
    ["calabrese2016"],
  );
  if (device.input === "touch") {
    const sigma = f(touchSigmaMm(profile.age), 2);
    const lapse = f(touchLapse(profile.age) * 100);
    add(
      "touch",
      { en: "How far taps land from where the person aims; how often a tap slips completely", ja: "タップした位置のずれ（標準偏差）と、大きさに関係なく外れる割合" },
      { en: `${sigma} mm; ${lapse}% of taps`, ja: `${sigma}mm、${lapse}%` },
      ["kobayashi2011", "bi2013"],
      `σ per axis ${sigma} mm, lapse rate ${lapse}%`,
    );
  } else {
    const t44 = fittsMs(344, 44, profile.age);
    const t16 = fittsMs(344, 16, profile.age);
    const y44 = fittsMs(344, 44, 25);
    const y16 = fittsMs(344, 16, 25);
    add(
      "mouse",
      { en: "Time to point at a large (44 px) and a small (16 px) button (Fitts's law)", ja: "大きいボタン（44px）と小さいボタン（16px）を押すまでの時間（フィッツの法則）" },
      { en: `${sec(t44)} s / ${sec(t16)} s (age 25: ${sec(y44)} s / ${sec(y16)} s)`, ja: `${sec(t44)}秒／${sec(t16)}秒（25歳では${sec(y44)}秒／${sec(y16)}秒）` },
      ["jastrzembski2007", "sleimenMalkoun2013b"],
      `${Math.round(t44)} / ${Math.round(t16)} ms (age 25: ${Math.round(y44)} / ${Math.round(y16)} ms)`,
    );
  }
  const h = hickMs(8, profile.age);
  const h25 = hickMs(8, 25);
  add(
    "choice",
    { en: "Time to choose between 8 options (Hick–Hyman law)", ja: "8つの中から1つを選ぶ時間（ヒック・ハイマンの法則）" },
    { en: `${sec(h)} s (age 25: ${sec(h25)} s)`, ja: `${sec(h)}秒（25歳では${sec(h25)}秒）` },
    ["sleimenMalkoun2013a"],
    `${Math.round(h)} ms (age 25: ${Math.round(h25)} ms)`,
  );
  const wm = workingMemoryChunks(profile.age);
  add(
    "wm",
    { en: "Things held in mind at once", ja: "一度に覚えておける数（作業記憶）" },
    { en: `about ${Math.round(wm)} (assumption, see SCIENCE.md)`, ja: `約${Math.round(wm)}個（仮定値。SCIENCE.md を参照）` },
    ["cowan2001", "jastrzembski2007"],
    `${wm} chunks (working-memory budget of the agent mode)`,
  );
  return items;
}
