/**
 * Citation registry. Every number in the simulator points at one or more of
 * these keys, and SCIENCE.md is generated from / checked against this file
 * (test/citations.test.ts verifies every key used in code exists here).
 *
 * `verified` records HOW we know the citation is real and says what we
 * claim: "fulltext" = numbers read from the open full text; "abstract" = the
 * abstract/metadata supports the use; "metadata" = we confirmed the paper
 * exists (DOI resolves) but could not read the content, so it is cited only
 * as background, never as the source of a number.
 */
export interface Citation {
  short: string;
  authors: string;
  year: number;
  title: string;
  venue: string;
  doi?: string;
  url?: string;
  verified: "fulltext" | "abstract" | "metadata" | "standard";
  /** What we use it for. */
  usedFor: string;
}

export const CITATIONS: Record<string, Citation> = {
  // ---------- Image-processing method ----------
  peli1990: {
    short: "Peli 1990, Contrast in complex images",
    authors: "Peli E",
    year: 1990,
    title: "Contrast in complex images",
    venue: "J Opt Soc Am A 7(10):2032–2040",
    doi: "10.1364/JOSAA.7.002032",
    url: "https://pubmed.ncbi.nlm.nih.gov/2231113/",
    verified: "abstract",
    usedFor: "Local band-limited contrast (band-pass ÷ local low-pass) and pyramid-based threshold simulation.",
  },
  peli1996: {
    short: "Peli 1996, Test of a model of foveal vision by using simulations",
    authors: "Peli E",
    year: 1996,
    title: "Test of a model of foveal vision by using simulations",
    venue: "J Opt Soc Am A 13(6):1131–1138",
    doi: "10.1364/JOSAA.13.001131",
    verified: "metadata",
    usedFor: "Background: CSF-threshold image simulation validated against observers (hard-threshold variant used in ablation).",
  },
  burtAdelson1983: {
    short: "Burt & Adelson 1983, The Laplacian pyramid",
    authors: "Burt PJ, Adelson EH",
    year: 1983,
    title: "The Laplacian Pyramid as a Compact Image Code",
    venue: "IEEE Trans Commun 31(4):532–540",
    doi: "10.1109/TCOM.1983.1095851",
    verified: "metadata",
    usedFor: "Band decomposition with the 5-tap binomial generating kernel.",
  },
  georgesonSullivan1975: {
    short: "Georgeson & Sullivan 1975, Contrast constancy",
    authors: "Georgeson MA, Sullivan GD",
    year: 1975,
    title: "Contrast constancy: deblurring in human vision by spatial frequency channels",
    venue: "J Physiol 252(3):627–656",
    doi: "10.1113/jphysiol.1975.sp011162",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC1348487/",
    verified: "abstract",
    usedFor: "Suprathreshold contrast is perceived veridically despite large threshold differences → keep visible contrast, remove sub-threshold contrast.",
  },
  srgb: {
    short: "IEC 61966-2-1 (sRGB)",
    authors: "IEC",
    year: 1999,
    title: "Multimedia systems and equipment – Colour measurement and management – Part 2-1: Default RGB colour space – sRGB",
    venue: "IEC standard",
    verified: "standard",
    usedFor: "sRGB transfer function and primaries (luminance weights 0.2126/0.7152/0.0722).",
  },
  // ---------- Viewing geometry ----------
  bababekova2011: {
    short: "Bababekova et al. 2011, Font size and viewing distance of handheld smart phones",
    authors: "Bababekova Y, Rosenfield M, Hue JE, Huang RR",
    year: 2011,
    title: "Font Size and Viewing Distance of Handheld Smart Phones",
    venue: "Optom Vis Sci 88(7):795–797",
    doi: "10.1097/OPX.0b013e3182198792",
    url: "https://pubmed.ncbi.nlm.nih.gov/21499163/",
    verified: "abstract",
    usedFor: "Phone viewing distance for web pages: mean 32.2 cm (range 19–60 cm, n=100; abstract). Sample was not older adults — see SCIENCE.md limitations.",
  },

  // ---------- Reading ----------
  calabrese2016: {
    short: "Calabrèse et al. 2016, Baseline MNREAD measures from childhood to old age",
    authors: "Calabrèse A, Cheong AMY, Cheung SH, He Y, Kwon M, Mansfield JS, Subramanian A, Yu D, Legge GE",
    year: 2016,
    title: "Baseline MNREAD Measures for Normally Sighted Subjects From Childhood to Old Age",
    venue: "Invest Ophthalmol Vis Sci 57(8):3836–3843",
    doi: "10.1167/iovs.16-19580",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4961000/",
    verified: "fulltext",
    usedFor: "Critical print size 0.08 (≤23 y) → 0.21 (68 y) → 0.34 logMAR (81 y); max reading speed 200 → 175 wpm (81 y).",
  },
  // ---------- Motor ----------
  kobayashi2011: {
    short: "Kobayashi et al. 2011, Elderly user evaluation of mobile touchscreen interactions",
    authors: "Kobayashi M, Hiyama A, Miura T, Asakawa C, Hirose M, Ifukube T",
    year: 2011,
    title: "Elderly user evaluation of mobile touchscreen interactions",
    venue: "INTERACT 2011, LNCS 6946:83–99",
    doi: "10.1007/978-3-642-23774-4_9",
    url: "https://link.springer.com/content/pdf/10.1007/978-3-642-23774-4_9.pdf",
    verified: "fulltext",
    usedFor: "Older adults' tap error rates 39 % / 6.5 % / 5.6 % at 30/50/70 px on a 163-ppi phone; tap contact 105–114 ms; touch offsets.",
  },
  bi2013: {
    short: "Bi, Li & Zhai 2013, FFitts law",
    authors: "Bi X, Li Y, Zhai S",
    year: 2013,
    title: "FFitts law: modeling finger touch with Fitts' law",
    venue: "CHI 2013:1363–1372",
    doi: "10.1145/2470654.2466180",
    verified: "fulltext",
    usedFor: "Young adults' absolute finger precision σa ≈ 1.5 mm (ages 18–45).",
  },
  findlater2013: {
    short: "Findlater et al. 2013, Age-related differences: touchscreens vs mouse",
    authors: "Findlater L, Froehlich JE, Fattal K, Wobbrock JO, Dastyar T",
    year: 2013,
    title: "Age-related differences in performance with touchscreens compared to traditional mouse input",
    venue: "CHI 2013:343–346",
    doi: "10.1145/2470654.2470703",
    url: "https://faculty.washington.edu/wobbrock/pubs/chi-13.04.pdf",
    verified: "fulltext",
    usedFor: "Older (61–86) vs younger: mouse 1.62 vs 0.79 s, touch 1.06 vs 0.66 s; error 4.18 % vs 2.89 % (mouse), 0.75 % vs 0.26 % (touch); dragging slowest for older adults on touch.",
  },
  jin2007: {
    short: "Jin, Plocher & Kiff 2007, Touch screen UIs for older adults: button size and spacing",
    authors: "Jin ZX, Plocher T, Kiff L",
    year: 2007,
    title: "Touch screen user interfaces for older adults: button size and spacing",
    venue: "UAHCI 2007, LNCS 4554:933–941",
    doi: "10.1007/978-3-540-73279-2_104",
    verified: "fulltext",
    usedFor: "Older adults (50–85): ≥ 11.43 mm isolated buttons, 16.51–19.05 mm in rows; spacing 3.17–12.7 mm (6.35 mm preferred); 0 mm spacing least accurate.",
  },
  leitao2012: {
    short: "Leitão & Silva 2012, Target and spacing sizes for smartphone UIs for older adults",
    authors: "Leitão R, Silva PA",
    year: 2012,
    title: "Target and spacing sizes for smartphone user interfaces for older adults: design patterns based on an evaluation with users",
    venue: "PLoP 2012",
    url: "https://mural.maynoothuniversity.ie/6045/1/PS-Target-Spacing.pdf",
    verified: "fulltext",
    usedFor: "Older adults on smartphones: tap targets ≥ 14 mm, swipe targets ≥ 17.5 mm.",
  },
  sleimenMalkoun2013a: {
    short: "Sleimen-Malkoun, Temprado & Berton 2013, Hick–Hyman and Fitts' laws with age",
    authors: "Sleimen-Malkoun R, Temprado JJ, Berton E",
    year: 2013,
    title: "Age-related dedifferentiation of cognitive and motor slowing: insight from the comparison of Hick–Hyman and Fitts' laws",
    venue: "Front Aging Neurosci 5:62",
    doi: "10.3389/fnagi.2013.00062",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3797466/",
    verified: "fulltext",
    usedFor: "Choice RT: young 316.7 + 76.9·log2 N ms, old (78 ± 7 y) 396.5 + 134.9·log2 N ms; Fitts slope 147 vs 105 ms/bit.",
  },
  sleimenMalkoun2013b: {
    short: "Sleimen-Malkoun, Temprado & Berton 2013, Movement patterns in discrete Fitts' task",
    authors: "Sleimen-Malkoun R, Temprado JJ, Berton E",
    year: 2013,
    title: "Age-related changes of movement patterns in discrete Fitts' task",
    venue: "BMC Neurosci 14:145",
    doi: "10.1186/1471-2202-14-145",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3833178/",
    verified: "fulltext",
    usedFor: "Age-related slowing mainly as an intercept increase (≈ +400 ms at ~80 y).",
  },
  jastrzembski2007: {
    short: "Jastrzembski & Charness 2007, The Model Human Processor and the older adult",
    authors: "Jastrzembski TS, Charness N",
    year: 2007,
    title: "The Model Human Processor and the older adult: Parameter estimation and validation within a mobile phone task",
    venue: "J Exp Psychol Appl 13(4):224–248",
    doi: "10.1037/1076-898X.13.4.224",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4591021/",
    verified: "fulltext",
    usedFor: "Older-adult MHP parameters: Fitts slope 175 vs 100 ms/bit; effective WM 5.4 vs 7 items; motor cycle 146 vs 70 ms.",
  },
  hollinworth: {
    short: "Hollinworth & Hwang, Improving computer interaction for older people – studying mouse clicks",
    authors: "Hollinworth N, Hwang F",
    year: 2008,
    title: "Improving computer interaction for older people – studying mouse clicks",
    venue: "University of Reading (CentAUR 1118); year and venue not verified",
    url: "https://centaur.reading.ac.uk/1118/",
    verified: "fulltext",
    usedFor: "Double-click: successful interval 234 vs 152 ms; 68 % of older adults' errors from pointer moving ≥ 5 px between clicks.",
  },
  // ---------- Cognition ----------
  lima1991: {
    short: "Lima, Hale & Myerson 1991, How general is general slowing?",
    authors: "Lima SD, Hale S, Myerson J",
    year: 1991,
    title: "How general is general slowing? Evidence from the lexical domain",
    venue: "Psychol Aging 6(3):416–425",
    doi: "10.1037/0882-7974.6.3.416",
    verified: "abstract",
    usedFor: "Brinley slope ≈ 1.5 (lexical) and ≈ 2.0 (non-lexical), older 65–75 vs younger.",
  },
  cowan2001: {
    short: "Cowan 2001, The magical number 4",
    authors: "Cowan N",
    year: 2001,
    title: "The magical number 4 in short-term memory: A reconsideration of mental storage capacity",
    venue: "Behav Brain Sci 24(1):87–114",
    doi: "10.1017/S0140525X01003922",
    verified: "abstract",
    usedFor: "Young-adult capacity ≈ 4 chunks.",
  },
  hale2011: {
    short: "Hale et al. 2011, Age differences in working memory span",
    authors: "Hale S, Rose NS, Myerson J, Strube MJ, Sommers M, Tye-Murray N, Spehar B",
    year: 2011,
    title: "The structure of working memory abilities across the adult life span",
    venue: "Psychol Aging 26(1):92–110",
    doi: "10.1037/a0021483",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3062735/",
    verified: "fulltext",
    usedFor: "Cross-sectional span decline ≈ −0.014 SD/yr (verbal complex), −0.024 SD/yr (spatial complex).",
  },
  leung2011: {
    short: "Leung, McGrenere & Graf 2011, Age-related differences in the initial usability of mobile device icons",
    authors: "Leung R, McGrenere J, Graf P",
    year: 2011,
    title: "Age-related differences in the initial usability of mobile device icons",
    venue: "Behav Inf Technol 30(5):629–642",
    doi: "10.1080/01449290903171308",
    url: "https://www.cs.ubc.ca/labs/edapt/papers/leung2011.pdf",
    verified: "fulltext",
    usedFor: "Unlabelled icons interpreted correctly 38 % (older) vs 52 % (younger); labelled 71 % vs 86 %.",
  },
  nngSeniors2013: {
    short: "Nielsen 2013, Usability for Senior Citizens: Improved, But Still Lacking",
    authors: "Nielsen J (NN/g)",
    year: 2013,
    title: "Usability for Senior Citizens: Improved, But Still Lacking",
    venue: "Nielsen Norman Group article, 28 May 2013",
    url: "https://www.nngroup.com/articles/usability-seniors-improvements/",
    verified: "fulltext",
    usedFor: "Seniors 65+ task success 55.3 % vs 74.5 % (21–55); 43 % slower; recommends ≥ 12 pt default text, large links with white space, avoiding hierarchical menus.",
  },
  // ---------- Standards ----------
  wcag22: {
    short: "W3C WCAG 2.2 (Recommendation, 12 Dec 2024)",
    authors: "W3C",
    year: 2024,
    title: "Web Content Accessibility Guidelines (WCAG) 2.2",
    venue: "W3C Recommendation",
    url: "https://www.w3.org/TR/WCAG22/",
    verified: "standard",
    usedFor: "Success criteria and thresholds mapped by each rule.",
  },
  jisx8341: {
    short: "JIS X 8341-3:2016 (= ISO/IEC 40500:2012 = WCAG 2.0)",
    authors: "JSA",
    year: 2016,
    title: "高齢者・障害者等配慮設計指針―情報通信における機器，ソフトウェア及びサービス―第3部：ウェブコンテンツ",
    venue: "Japanese Industrial Standard",
    url: "https://waic.jp/docs/jis2016/understanding/201604/",
    verified: "standard",
    usedFor: "Japanese mapping of WCAG 2.0 success criteria (A/AA).",
  },
  digitalAgencyDS: {
    short: "デジタル庁デザインシステム (typography)",
    authors: "Digital Agency, Japan",
    year: 2025,
    title: "デジタル庁デザインシステム — タイポグラフィ",
    venue: "Digital Agency, Japan",
    url: "https://design.digital.go.jp/dads/foundations/typography/",
    verified: "fulltext",
    usedFor: "Japanese body text ≥ 16 px (under 14 px generally not allowed), line-height ≥ 1.5.",
  },
};

export function cite(...keys: string[]): string[] {
  for (const k of keys) if (!CITATIONS[k]) throw new Error(`Unknown citation key: ${k}`);
  return keys;
}
