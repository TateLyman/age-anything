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
};

export function cite(...keys: string[]): string[] {
  for (const k of keys) if (!CITATIONS[k]) throw new Error(`Unknown citation key: ${k}`);
  return keys;
}
