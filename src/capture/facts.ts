/**
 * The "facts" we read out of a live page. Everything downstream (rules,
 * findings, the agent's perception) works from these plain JSON objects, so
 * the same rules can later run on facts captured from a mobile app or a
 * different browser.
 *
 * Coordinates are CSS pixels in *page* space (0,0 = top-left of the document),
 * matching the full-page screenshot when devicePixelRatio is applied.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface TextBlock {
  id: number;
  /** Union of the client rects of this element's own text nodes. */
  rect: Rect;
  text: string;
  fontSizePx: number;
  /** Rendered x-height of the font in CSS px (canvas text metrics). */
  xHeightPx: number;
  fontWeight: number;
  fontFamily: string;
  fontStyle: string;
  lineHeightPx: number;
  letterSpacingPx: number;
  color: Rgba;
  /** Background estimated from the DOM (alpha-composited ancestors). */
  domBackground: Rgba;
  /** True when a background image/gradient was found under the text, so the
   * DOM background is unreliable and pixel measurement must be used. */
  backgroundUncertain: boolean;
  textTransform: string;
  textAlign: string;
  textDecoration: string;
  lang: string;
  isLink: boolean;
  /** Is the text inside a form control label / placeholder etc.? */
  role: "body" | "heading" | "link" | "button" | "label" | "placeholder" | "caption" | "other";
  lines: number;
  selector: string;
  /** Text has ruby (furigana) annotation. */
  hasRuby: boolean;
  /** Inside <q> or <blockquote>: someone else's words, quoted. Plain-language rules skip it. */
  quoted?: boolean;
}

export interface Target {
  id: number;
  rect: Rect;
  /** Additional fragments for inline links that wrap over lines. */
  fragments: Rect[];
  tag: string;
  role: string;
  name: string;
  visibleText: string;
  iconOnly: boolean;
  inputType?: string;
  hasLabel?: boolean;
  placeholder?: string;
  /** Event types registered on the element (addEventListener + on* attrs). */
  listeners: string[];
  draggable: boolean;
  /** Inline link inside a sentence (exempt from target-size per WCAG 2.5.8). */
  inline: boolean;
  /** Distinguishable from surrounding text by more than colour alone? */
  underlined: boolean;
  /** Visually looks like a control (border, background, or underline). */
  hasVisualAffordance: boolean;
  selector: string;
  inViewport: boolean;
  disabled: boolean;
}

export interface MediaFact {
  tag: string;
  rect: Rect;
  autoplay: boolean;
  muted: boolean;
  controls: boolean;
  hasCaptions: boolean;
  loop: boolean;
  src: string;
  selector: string;
}

export interface HoverRule {
  selector: string;
  property: string;
}

export interface MovingRegion {
  rect: Rect;
  selector: string;
  mutations: number;
  /** Looks like a carousel/slider by name or ARIA. */
  carouselLike: boolean;
  hasPauseControl: boolean;
}

export interface OverlayFact {
  rect: Rect;
  selector: string;
  coverage: number;
  text: string;
}

export interface PageFacts {
  url: string;
  finalUrl: string;
  title: string;
  lang: string;
  viewport: { width: number; height: number };
  devicePixelRatio: number;
  pageHeight: number;
  pageWidth: number;
  texts: TextBlock[];
  targets: Target[];
  media: MediaFact[];
  hoverRules: HoverRule[];
  movingRegions: MovingRegion[];
  overlays: OverlayFact[];
  infiniteAnimations: number;
  metaRefreshSeconds: number | null;
  viewportMeta: string | null;
  headings: { level: number; text: string }[];
  landmarks: string[];
  formFieldCount: number;
  /** Text visible in the first viewport (for reading-time and choice counts). */
  firstViewportText: string;
  capturedAt: string;
  truncated: boolean;
}
