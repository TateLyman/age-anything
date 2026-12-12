import { describe, expect, it } from "vitest";
import { cut, renderHtml } from "../../src/report/html.ts";
import { summaryMarkdown } from "../../src/report/write.ts";
import { fixtureResult } from "../report-fixture.ts";

describe("HTML report", () => {
  const html = renderHtml([fixtureResult()], { lang: "en" });
  it("explains the score, caps the tier and marks untested domains", () => {
    expect(html).toContain("85 or more: Age-Ready");
    expect(html).toContain("Not checked: no audio or video on this page");
    expect(html).toContain("確認対象なし（音声・動画がありません）");
    expect(html).not.toMatch(/Hearing<\/span><\/span><span class="bar"/);
    expect(html).toMatch(/class="tier"><span class="i18n" lang="en">Needs work</);
  });
  it("tags every bilingual span and keeps the language switch visible", () => {
    expect(html).toContain('<button type="button" lang="ja" data-set-lang="ja"');
    expect(html).toContain("html[data-lang=en] .i18n[lang=ja]");
    expect(html).not.toMatch(/\[lang=ja\]:not\(html\)/);
  });
  it("tags page excerpts with their own language", () => {
    expect(html).toMatch(/<q lang="ja">予約内容確認/);
    expect(html).toMatch(/<q lang="en">Fri<\/q>/);
  });
  it("shows one card per rule with the severity breakdown and the other affected elements", () => {
    expect(html).toContain("15 places: 12 critical, 3 serious");
    expect(html).toContain("Also affected (14):");
    expect(html.match(/<article /g)).toHaveLength(2);
    expect(html).toContain('id="f-target-miss-rate-serious"');
  });
  it("uses words for thresholds, no false precision, and no Needed value for context-only measures", () => {
    expect(html).toContain("at most 5%");
    expect(html).toContain("64.2%");
    expect(html).toContain("16px以上");
    expect(html).toMatch(/412 ms<\/span>.*?<td class="nw"><span class="i18n" lang="en">—/s);
  });
  it("shows rule text in backticks as code, and low confidence as words", () => {
    expect(html).toContain("<code>&lt;label&gt;</code>");
    expect(html).toContain("Rough check — please verify.");
  });
  it("translates known warnings and tags the rest as English", () => {
    expect(html).toContain("85歳は一部の元データの範囲");
    expect(html).toContain('<span lang="en">Something unexpected</span>');
  });
});

describe("cut", () => {
  it("cuts at a word boundary and marks the cut", () => {
    expect(cut("By booking you agree to our terms. Cancellations less than 24 hours", 40)).toBe("By booking you agree to our terms…");
    expect(cut("short", 40)).toBe("short");
    expect(cut("予約内容確認通知送信設定変更手続完了後", 5)).toBe("予約内容確…");
  });
});

describe("summary.md", () => {
  it("is in the chosen language, names the tier and keeps tags in backticks", () => {
    const en = summaryMarkdown([fixtureResult()], { lang: "en" });
    expect(en).toMatch(/\*\*68\/100 · Needs work\*\*/);
    expect(en).toContain("Hearing: not checked");
    expect(en).toContain("`<label>`");
    expect(en.match(/\| ▲ Critical \|/g)).toHaveLength(1);
    const ja = summaryMarkdown([fixtureResult()], { lang: "ja" });
    expect(ja).toContain("**68/100・改善が必要**");
    expect(ja).toContain("聞こえ：確認対象なし");
    expect(ja).toContain("「Fri」");
    expect(ja).toContain("| ▲ 緊急 |");
  });
});
