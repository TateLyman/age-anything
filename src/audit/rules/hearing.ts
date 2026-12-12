/**
 * Hearing rules. Age-related hearing loss mostly removes high frequencies
 * (consonants), so speech in video gets hard to follow, particularly with
 * background music. Captions are the fix. These are standards checks; the
 * audio simulation itself is optional and lives in sim/hearing.ts.
 */
import { grouped, type Instance, type Rule, short } from "../context.ts";
import { STD } from "../standards.ts";

export const captions: Rule = {
  meta: {
    id: "media-captions",
    domain: "hearing",
    title: { en: "Video without captions", ja: "字幕のない動画" },
    rationale: {
      en: "Age-related hearing loss removes high-frequency sounds first, making speech harder to follow. Captions let people read what they can't hear (WCAG success criterion 1.2.2).",
      ja: "加齢による難聴では高い音から聞こえにくくなり、話し言葉が聞き取りにくくなります。字幕があれば、聞こえない部分を読んで補えます（WCAG 達成基準 1.2.2）。",
    },
    citations: ["wcag22", "jisx8341"],
    standards: STD.captions(true),
    uses: ["hearing"],
  },
  run(ctx) {
    const inst: Instance[] = [];
    for (const m of ctx.facts.media) {
      if (m.hasCaptions) continue;
      const embed = m.tag === "iframe";
      inst.push({
        selector: m.selector,
        rect: m.rect,
        excerpt: short(m.src, 70),
        badness: embed ? 1 : 2,
        severity: embed ? "minor" : "serious",
        confidence: embed ? 0.3 : 0.8,
        measurements: [],
      });
    }
    return grouped(
      this.meta,
      inst,
      (_w, n, sev) =>
        sev === "minor"
          ? {
              title: { en: n === 1 ? "1 embedded video: check captions" : `${n} embedded videos: check captions`, ja: `埋め込み動画${n}件：字幕を確認してください` },
              description: {
                en: "This video is embedded from another site, so we can't see whether it has captions.",
                ja: "他サイトから埋め込まれた動画のため、字幕の有無を確認できません。",
              },
              fix: {
                en: "Make sure the video has accurate captions (not only auto-generated) and that they are on by default where possible.",
                ja: "自動生成だけに頼らず、正確な字幕を用意してください。できれば、最初から字幕が表示されるようにしてください。",
              },
            }
          : {
              title: { en: n === 1 ? "1 video has no captions" : `${n} videos have no captions`, ja: `字幕のない動画が${n}件` },
              description: { en: "No caption track was found for this video.", ja: "この動画には字幕トラックが見つかりませんでした。" },
              fix: { en: 'Add a `<track kind="captions">` with accurate captions.', ja: '正確な字幕の `<track kind="captions">` を追加してください。' },
            },
      { standards: (sev) => STD.captions(sev !== "minor") },
    );
  },
};

export const autoplayAudio: Rule = {
  meta: {
    id: "autoplay-audio",
    domain: "hearing",
    title: { en: "Sound starts playing by itself", ja: "音が勝手に鳴り出す" },
    rationale: {
      en: "Unexpected sound is startling, competes with screen readers and hearing aids, and is hard to stop if the control is small (WCAG success criterion 1.4.2).",
      ja: "予期しない音は驚かせ、スクリーンリーダーや補聴器の音と競合し、停止ボタンが小さいと止めにくくなります（WCAG 達成基準 1.4.2）。",
    },
    citations: ["wcag22", "jisx8341"],
    standards: STD.audioControl(true),
    uses: ["hearing"],
  },
  run(ctx) {
    const inst: Instance[] = [];
    for (const m of ctx.facts.media) {
      if (!m.autoplay || m.muted || m.tag === "iframe") continue;
      inst.push({
        selector: m.selector,
        rect: m.rect,
        excerpt: short(m.src, 70),
        badness: m.controls ? 1 : 2,
        severity: m.controls ? "moderate" : "serious",
        confidence: 0.8,
        measurements: [],
      });
    }
    return grouped(this.meta, inst, (_w, n) => ({
      title: {
        en: n === 1 ? "1 audio or video plays sound by itself" : `${n} audio or video elements play sound by themselves`,
        ja: `音声つきで自動再生されるメディアが${n}件`,
      },
      description: { en: "Sound plays without the person choosing to start it.", ja: "利用者が選んでいないのに音が再生されます。" },
      fix: {
        en: "Don't autoplay sound; start muted with a large, visible unmute/play control.",
        ja: "音声は自動再生しないでください。消音で始め、大きく見える再生・消音解除ボタンを付けてください。",
      },
    }));
  },
};

export const HEARING_RULES: Rule[] = [captions, autoplayAudio];
