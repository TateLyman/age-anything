/**
 * The "what we simulated" table shown in every report: each model's output
 * for this person and device, with its sources. This is how a reader can
 * check that the simulation is not a cartoon blur.
 */

import { criticalPrintSizeLogMAR, hickMs, maxReadingWpm, workingMemoryChunks, xHeightArcminFromLogMAR } from "../science/cognition.ts";
import type { DeviceProfile } from "../science/devices.ts";
import { fittsMs, touchLapse, touchSigmaMm } from "../science/motor.ts";
import { AMBIENT } from "../science/vision.ts";
import type { VisionSummary } from "../sim/pipeline.ts";
import type { AgeProfile } from "./profiles.ts";
import type { SimSummaryItem } from "./result.ts";

const f = (v: number, d = 1) => v.toFixed(d);

export function simulationSummary(profile: AgeProfile, device: DeviceProfile, v: VisionSummary, light: keyof typeof AMBIENT): SimSummaryItem[] {
  const items: SimSummaryItem[] = [];
  const add = (key: string, en: string, ja: string, value: string, citations: string[]) => items.push({ key, label: { en, ja }, value, citations });
  add("distance", "Viewing distance", "視距離", `${device.viewingDistanceCm} cm (${device.label.en})`, device.sourceKeys);
  add(
    "correction",
    "Glasses",
    "眼鏡",
    profile.correction === "readers" ? "reading glasses (+2.5 D, assumed)" : profile.correction === "progressive" ? "progressive lenses (fully corrected)" : "none",
    [],
  );
  add("light", "Room light", "周囲の明るさ", `${AMBIENT[light].label.en} (${AMBIENT[light].lux} lux) — veil ${f(v.ambientVeilRel * 100)}% of white`, ["chen2018"]);
  add("pupil", "Pupil diameter", "瞳孔径", `${f(v.pupilMm, 2)} mm`, ["watsonYellott2012"]);
  add("lens", "Light reaching the retina (L, M, S cones vs age 25)", "網膜に届く光（25歳比 L/M/S）", v.lensWhiteAttenuation.map((x) => `${Math.round(x * 100)}%`).join(" / "), [
    "pokorny1987",
    "wernerSchefrin1993",
  ]);
  add("straylight", "Extra straylight (share of light scattered)", "眼内散乱光の増加", `${f(v.straylightFraction * 100)}%`, ["cie146", "longhi2019"]);
  add("defocus", "Uncorrected focus error at this distance", "この距離でのピントのずれ", `${f(v.defocusD, 2)} D → blur disk ${f(v.blurArcmin)} arcmin`, [
    "hofstetter1950",
    "anderson2014",
    "strasburger2018",
  ]);
  const ratios = v.bandCpd.map((c, i) => `${f(c)} cpd ×${f(v.bandThresholdRatio[i] ?? 1)}`).filter((_, i) => i < 5);
  add("csf", "Contrast threshold raised (by detail size)", "コントラスト閾値の上昇（細かさ別）", ratios.join(", "), ["mantiukRamponi", "owsley1983", "peli1990"]);
  add(
    "color",
    "Colour discrimination threshold (blue–yellow, red–green)",
    "色の識別閾値（青-黄・赤-緑）",
    `×${f(v.colorThresholds.sOld / v.colorThresholds.sYoung)}, ×${f(v.colorThresholds.lOld / v.colorThresholds.lYoung)}`,
    ["shinomori2016"],
  );
  const cps = criticalPrintSizeLogMAR(profile.age);
  const xh = xHeightArcminFromLogMAR(cps);
  const xhMm = device.viewingDistanceCm * 10 * Math.tan(((xh / 60) * Math.PI) / 180);
  add(
    "cps",
    "Smallest text read at full speed (x-height)",
    "すらすら読める最小の文字（x ハイト）",
    `${f(cps, 2)} logMAR = ${f(xhMm, 2)} mm ≈ ${f(xhMm / device.mmPerCssPx)} CSS px x-height`,
    ["calabrese2016"],
  );
  add("reading", "Maximum reading speed", "最大読書速度", `${Math.round(maxReadingWpm(profile.age))} words/min`, ["calabrese2016"]);
  if (device.input === "touch") {
    add("touch", "Tap scatter (σ per axis) and lapse rate", "タップのばらつき（σ）と失敗率", `${f(touchSigmaMm(profile.age), 2)} mm, ${f(touchLapse(profile.age) * 100)}%`, [
      "kobayashi2011",
      "bi2013",
    ]);
  } else {
    const t44 = fittsMs(344, 44, profile.age);
    const t16 = fittsMs(344, 16, profile.age);
    add(
      "mouse",
      "Pointing time to a 44 px / 16 px target (Fitts)",
      "44px／16px の対象を指す時間（Fitts）",
      `${Math.round(t44)} / ${Math.round(t16)} ms (age 25: ${Math.round(fittsMs(344, 44, 25))} / ${Math.round(fittsMs(344, 16, 25))} ms)`,
      ["jastrzembski2007", "sleimenMalkoun2013b"],
    );
  }
  add(
    "choice",
    "Choice time for 8 options (Hick–Hyman)",
    "8択の選択時間（ヒック・ハイマン）",
    `${Math.round(hickMs(8, profile.age))} ms (age 25: ${Math.round(hickMs(8, 25))} ms)`,
    ["sleimenMalkoun2013a"],
  );
  add("wm", "Working memory (chunks, agent budget)", "作業記憶（チャンク数）", `${workingMemoryChunks(profile.age)} (assumption, see SCIENCE.md)`, [
    "cowan2001",
    "jastrzembski2007",
  ]);
  return items;
}
