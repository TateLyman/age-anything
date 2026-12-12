/**
 * Code that runs INSIDE the page being tested.
 *
 * Playwright serialises these functions with Function.prototype.toString and
 * evaluates them in the page, so they must be completely self-contained: no
 * imports, no references to anything outside their own body.
 */
import type { PageFacts } from "./facts.ts";

/**
 * Installed before any page script runs (page.addInitScript). It wraps
 * EventTarget.prototype.addEventListener so we can later ask "does this
 * element listen for dblclick / pointerdown+move / long-press?" — something
 * the DOM itself cannot tell us. It also starts a MutationObserver that
 * counts attribute/child changes per element, so we can spot regions that
 * change by themselves (auto-advancing carousels, tickers).
 */
export function initScript(): void {
  const w = window as unknown as Record<string, unknown>;
  if (w.__ageAnything) return;
  const listeners = new WeakMap<EventTarget, Set<string>>();
  const mutations = new Map<Element, number>();
  w.__ageAnything = { listeners, mutations, startedAt: performance.now() };
  const orig = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (this: EventTarget, type: string, ...rest: unknown[]) {
    try {
      let s = listeners.get(this);
      if (!s) {
        s = new Set();
        listeners.set(this, s);
      }
      s.add(type);
    } catch {
      /* never break the page */
    }
    // biome-ignore lint/suspicious/noExplicitAny: forwarding arbitrary args
    return (orig as any).call(this, type, ...rest);
  } as typeof orig;
  const start = () => {
    try {
      const mo = new MutationObserver((recs) => {
        for (const r of recs) {
          const el = (r.target.nodeType === 1 ? r.target : r.target.parentElement) as Element | null;
          if (!el) continue;
          mutations.set(el, (mutations.get(el) ?? 0) + 1);
        }
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class", "aria-hidden", "transform"], childList: true, subtree: true });
    } catch {
      /* ignore */
    }
  };
  if (document.documentElement) start();
  else document.addEventListener("DOMContentLoaded", start);
}

/** Reset mutation counters (called after the page has settled, so that the
 * initial render does not count as "movement"). */
export function resetMutations(): void {
  const st = (window as unknown as { __ageAnything?: { mutations: Map<Element, number> } }).__ageAnything;
  st?.mutations.clear();
}

/** Collect {@link PageFacts}. `observedMs` is how long mutations have been
 * observed since {@link resetMutations}. */
export function extractFacts(args: { maxTexts: number; maxTargets: number; observedMs: number }): PageFacts {
  const st = (
    window as unknown as {
      __ageAnything?: { listeners: WeakMap<EventTarget, Set<string>>; mutations: Map<Element, number> };
    }
  ).__ageAnything;
  const sx = window.scrollX;
  const sy = window.scrollY;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let nextId = 1;
  let truncated = false;

  const toRect = (r: DOMRect) => ({ x: r.left + sx, y: r.top + sy, w: r.width, h: r.height });

  const parseColor = (s: string) => {
    // Computed colours come back as rgb()/rgba() or, for some modern colour
    // syntaxes, as color(srgb r g b / a). Anything else is treated as opaque
    // black, which only ever errs towards reporting *more* contrast.
    let m = s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/);
    if (m) {
      let a = m[4] === undefined ? 1 : m[4].endsWith("%") ? Number.parseFloat(m[4]) / 100 : Number(m[4]);
      if (Number.isNaN(a)) a = 1;
      return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a };
    }
    m = s.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/);
    if (m) return { r: Number(m[1]) * 255, g: Number(m[2]) * 255, b: Number(m[3]) * 255, a: m[4] === undefined ? 1 : Number(m[4]) };
    return { r: 0, g: 0, b: 0, a: s === "transparent" ? 0 : 1 };
  };

  const cssPath = (el: Element): string => {
    const parts: string[] = [];
    let e: Element | null = el;
    while (e && e.nodeType === 1 && parts.length < 5) {
      let p = e.tagName.toLowerCase();
      if (e.id && /^[A-Za-z][\w-]*$/.test(e.id)) {
        parts.unshift(`${p}#${e.id}`);
        break;
      }
      const cls = Array.from(e.classList)
        .filter((c) => /^[A-Za-z][\w-]{0,30}$/.test(c))
        .slice(0, 2);
      if (cls.length) p += `.${cls.join(".")}`;
      const parent: Element | null = e.parentElement;
      if (parent) {
        const same = Array.from(parent.children).filter((c) => c.tagName === e!.tagName);
        if (same.length > 1) p += `:nth-of-type(${same.indexOf(e) + 1})`;
      }
      parts.unshift(p);
      e = parent;
    }
    return parts.join(" > ");
  };

  const visible = (el: Element) => {
    const anyEl = el as Element & { checkVisibility?: (o: object) => boolean };
    if (anyEl.checkVisibility && !anyEl.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0.5 && r.height > 0.5;
  };

  // Background behind an element: walk up compositing translucent colours.
  const backgroundOf = (el: Element) => {
    const layers: { r: number; g: number; b: number; a: number }[] = [];
    let uncertain = false;
    let e: Element | null = el;
    while (e) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage && cs.backgroundImage !== "none") uncertain = true;
      const c = parseColor(cs.backgroundColor);
      if (c.a > 0) {
        layers.push(c);
        if (c.a >= 0.999) break;
      }
      e = e.parentElement;
    }
    // Composite from the bottom (white canvas) up.
    let out = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) {
      const c = layers[i]!;
      out = { r: c.r * c.a + out.r * (1 - c.a), g: c.g * c.a + out.g * (1 - c.a), b: c.b * c.a + out.b * (1 - c.a), a: 1 };
    }
    return { color: out, uncertain };
  };

  const langOf = (el: Element) => (el.closest("[lang]")?.getAttribute("lang") ?? document.documentElement.lang ?? "").toLowerCase();

  // x-height of each rendered font, measured with canvas text metrics. Font
  // size alone is misleading: at the same CSS size, Verdana's x-height is
  // ~0.55 em and Garamond's ~0.40 em, and legibility follows x-height.
  const xhCanvas = document.createElement("canvas").getContext("2d");
  const xhCache = new Map<string, number>();
  const xHeightOf = (cs: CSSStyleDeclaration, sizePx: number) => {
    const key = `${cs.fontStyle} ${cs.fontWeight} ${sizePx}px ${cs.fontFamily}`;
    let v = xhCache.get(key);
    if (v === undefined) {
      v = sizePx * 0.5;
      if (xhCanvas) {
        xhCanvas.font = key;
        const m = xhCanvas.measureText("x");
        if (m.actualBoundingBoxAscent > 0) v = m.actualBoundingBoxAscent;
      }
      xhCache.set(key, v);
    }
    return v;
  };

  // ---------- Text blocks ----------
  const texts: PageFacts["texts"] = [];
  const byParent = new Map<Element, Text[]>();
  const walker = document.createTreeWalker(document.body ?? document.documentElement, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      if (!n.nodeValue?.trim()) return NodeFilter.FILTER_REJECT;
      const p = n.parentElement;
      if (!p) return NodeFilter.FILTER_REJECT;
      const tag = p.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "TEMPLATE" || tag === "RT" || tag === "RP") return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const p = n.parentElement!;
    let arr = byParent.get(p);
    if (!arr) {
      arr = [];
      byParent.set(p, arr);
    }
    arr.push(n as Text);
  }
  for (const [el, nodes] of byParent) {
    if (texts.length >= args.maxTexts) {
      truncated = true;
      break;
    }
    if (!visible(el)) continue;
    const range = document.createRange();
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const t of nodes) {
      range.selectNodeContents(t);
      for (const r of Array.from(range.getClientRects())) {
        if (r.width < 0.5 || r.height < 0.5) continue;
        x0 = Math.min(x0, r.left);
        y0 = Math.min(y0, r.top);
        x1 = Math.max(x1, r.right);
        y1 = Math.max(y1, r.bottom);
      }
    }
    if (!(x1 > x0 && y1 > y0)) continue;
    const cs = getComputedStyle(el);
    const fontSizePx = Number.parseFloat(cs.fontSize) || 16;
    const lh = cs.lineHeight === "normal" ? fontSizePx * 1.2 : Number.parseFloat(cs.lineHeight) || fontSizePx * 1.2;
    const { color: bg, uncertain } = backgroundOf(el);
    const link = el.closest("a[href]");
    const heading = el.closest("h1,h2,h3,h4,h5,h6,[role=heading]");
    const button = el.closest("button,[role=button],input[type=submit],input[type=button]");
    const label = el.closest("label,legend");
    const caption = el.closest("figcaption,caption,small");
    const role = link ? "link" : button ? "button" : heading ? "heading" : label ? "label" : caption ? "caption" : "body";
    const text = nodes
      .map((t) => t.nodeValue ?? "")
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    texts.push({
      id: nextId++,
      rect: { x: x0 + sx, y: y0 + sy, w: x1 - x0, h: y1 - y0 },
      text: text.slice(0, 400),
      fontSizePx,
      xHeightPx: xHeightOf(cs, fontSizePx),
      fontWeight: Number(cs.fontWeight) || 400,
      fontFamily: cs.fontFamily,
      fontStyle: cs.fontStyle,
      lineHeightPx: lh,
      letterSpacingPx: cs.letterSpacing === "normal" ? 0 : Number.parseFloat(cs.letterSpacing) || 0,
      color: parseColor(cs.color),
      domBackground: bg,
      backgroundUncertain: uncertain,
      textTransform: cs.textTransform,
      textAlign: cs.textAlign,
      textDecoration: cs.textDecorationLine,
      lang: langOf(el),
      isLink: !!link,
      role,
      lines: Math.max(1, Math.round((y1 - y0) / lh)),
      selector: cssPath(el),
      hasRuby: !!el.closest("ruby") || !!el.querySelector?.("ruby"),
      quoted: !!el.closest("q,blockquote"),
    });
  }
  // Placeholders are text too (and a classic older-adult trap).
  for (const inp of Array.from(document.querySelectorAll("input[placeholder],textarea[placeholder]"))) {
    if (!visible(inp) || texts.length >= args.maxTexts) continue;
    const el = inp as HTMLInputElement;
    if (el.value) continue;
    const cs = getComputedStyle(el, "::placeholder");
    const r = el.getBoundingClientRect();
    const fontSizePx = Number.parseFloat(cs.fontSize) || 16;
    const { color: bg, uncertain } = backgroundOf(el);
    texts.push({
      id: nextId++,
      rect: toRect(r),
      text: el.placeholder.slice(0, 200),
      fontSizePx,
      xHeightPx: xHeightOf(cs, fontSizePx),
      fontWeight: Number(cs.fontWeight) || 400,
      fontFamily: cs.fontFamily,
      fontStyle: cs.fontStyle,
      lineHeightPx: fontSizePx * 1.2,
      letterSpacingPx: 0,
      color: parseColor(cs.color),
      domBackground: bg,
      backgroundUncertain: uncertain,
      textTransform: cs.textTransform,
      textAlign: cs.textAlign,
      textDecoration: "none",
      lang: langOf(el),
      isLink: false,
      role: "placeholder",
      lines: 1,
      selector: cssPath(el),
      hasRuby: false,
    });
  }

  // ---------- Interactive targets ----------
  const targets: PageFacts["targets"] = [];
  const INTERACTIVE =
    "a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=checkbox],[role=radio],[role=tab],[role=menuitem],[role=switch],[role=option],[role=slider],[role=combobox],[tabindex]:not([tabindex='-1']),[onclick],[draggable=true]";
  const candidates = new Set<Element>(Array.from(document.querySelectorAll(INTERACTIVE)));
  // Elements that only got a click listener via JS, or look clickable.
  if (st) {
    for (const el of Array.from(document.querySelectorAll("body *"))) {
      const ls = st.listeners.get(el);
      if (ls && (ls.has("click") || ls.has("pointerdown") || ls.has("mousedown") || ls.has("touchstart") || ls.has("dblclick"))) candidates.add(el);
    }
  }
  const labelFor = (el: Element) => {
    const id = el.getAttribute("id");
    if (id && document.querySelector(`label[for="${CSS.escape(id)}"]`)) return true;
    if (el.closest("label")) return true;
    if (el.getAttribute("aria-label") || el.getAttribute("aria-labelledby")) return true;
    return false;
  };
  for (const el of candidates) {
    if (targets.length >= args.maxTargets) {
      truncated = true;
      break;
    }
    if (!visible(el)) continue;
    // Skip elements nested inside another candidate (count the outer control once),
    // except form inputs inside labels.
    let anc = el.parentElement;
    let nested = false;
    while (anc) {
      if (candidates.has(anc) && anc.tagName !== "LABEL") {
        nested = true;
        break;
      }
      anc = anc.parentElement;
    }
    if (nested) continue;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const html = el as HTMLElement;
    const tag = el.tagName.toLowerCase();
    const visibleText = (html.innerText ?? el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
    const img = el.querySelector("img[alt]");
    const name = (
      el.getAttribute("aria-label") ||
      (el.getAttribute("aria-labelledby") ?? "")
        .split(/\s+/)
        .map((i) => (i ? (document.getElementById(i)?.textContent ?? "") : ""))
        .join(" ")
        .trim() ||
      visibleText ||
      img?.getAttribute("alt") ||
      el.getAttribute("title") ||
      (el as HTMLInputElement).value ||
      el.getAttribute("placeholder") ||
      ""
    )
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 120);
    const hasGraphic = !!el.querySelector("svg,img,i,[class*=icon],[class*=Icon]");
    const symbolOnly = /^[\s\p{S}\p{P}\p{Emoji_Presentation}×☰⋮⋯…]*$/u.test(visibleText);
    const iconOnly = (visibleText === "" || symbolOnly) && (hasGraphic || symbolOnly) && !["input", "select", "textarea"].includes(tag);
    const ls = new Set(st?.listeners.get(el) ?? []);
    for (const a of Array.from(el.attributes)) if (a.name.startsWith("on")) ls.add(a.name.slice(2));
    const display = cs.display;
    const parentDisplay = el.parentElement ? getComputedStyle(el.parentElement).display : "block";
    // "Inline" in the WCAG 2.5.8 sense: a link inside a run of text.
    const inline =
      tag === "a" &&
      display === "inline" &&
      !!el.parentElement &&
      (el.parentElement.textContent ?? "").trim().length > visibleText.length + 15 &&
      /block|list-item|table-cell/.test(parentDisplay);
    const underlined = cs.textDecorationLine.includes("underline") || Number.parseFloat(cs.borderBottomWidth) > 0;
    const bgCol = parseColor(cs.backgroundColor);
    const hasBorder = ["Top", "Right", "Bottom", "Left"].some(
      (s) => Number.parseFloat(cs.getPropertyValue(`border-${s.toLowerCase()}-width`)) > 0 && cs.getPropertyValue(`border-${s.toLowerCase()}-style`) !== "none",
    );
    const fragments: { x: number; y: number; w: number; h: number }[] = [];
    if (display === "inline") for (const fr of Array.from(el.getClientRects())) if (fr.width > 0 && fr.height > 0) fragments.push(toRect(fr));
    const role = el.getAttribute("role") || (tag === "a" ? "link" : tag === "button" || tag === "summary" ? "button" : tag === "input" ? (el as HTMLInputElement).type : tag);
    targets.push({
      id: nextId++,
      rect: toRect(r),
      fragments,
      tag,
      role,
      name,
      visibleText,
      iconOnly,
      inputType: tag === "input" ? (el as HTMLInputElement).type : undefined,
      hasLabel: ["input", "select", "textarea"].includes(tag) ? labelFor(el) : undefined,
      placeholder: el.getAttribute("placeholder") ?? undefined,
      listeners: Array.from(ls).sort(),
      draggable: html.draggable === true && el.getAttribute("draggable") === "true",
      inline,
      underlined,
      hasVisualAffordance: underlined || bgCol.a > 0.05 || hasBorder || cs.boxShadow !== "none" || ["input", "select", "textarea"].includes(tag),
      selector: cssPath(el),
      inViewport: r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw,
      disabled: (el as HTMLButtonElement).disabled === true || el.getAttribute("aria-disabled") === "true",
    });
  }

  // ---------- Media ----------
  const media: PageFacts["media"] = [];
  for (const el of Array.from(document.querySelectorAll("video,audio"))) {
    const m = el as HTMLMediaElement;
    const isVideo = el.tagName === "VIDEO";
    if (isVideo && !visible(el) && !m.autoplay) continue;
    const tracks = Array.from(el.querySelectorAll("track")).filter((t) => /captions|subtitles/.test(t.getAttribute("kind") ?? "subtitles"));
    media.push({
      tag: el.tagName.toLowerCase(),
      rect: toRect(el.getBoundingClientRect()),
      autoplay: m.autoplay || !m.paused,
      muted: m.muted,
      controls: m.controls,
      hasCaptions: tracks.length > 0 || m.textTracks.length > 0,
      loop: m.loop,
      src: (m.currentSrc || m.src || "").slice(0, 200),
      selector: cssPath(el),
    });
  }
  for (const f of Array.from(document.querySelectorAll("iframe[src*='youtube'],iframe[src*='vimeo'],iframe[src*='player']"))) {
    if (!visible(f)) continue;
    const src = f.getAttribute("src") ?? "";
    media.push({
      tag: "iframe-video",
      rect: toRect(f.getBoundingClientRect()),
      autoplay: /autoplay=1/.test(src),
      muted: /mute=1/.test(src),
      controls: true,
      hasCaptions: /cc_load_policy=1/.test(src),
      loop: /loop=1/.test(src),
      src: src.slice(0, 200),
      selector: cssPath(f),
    });
  }

  // ---------- Hover-only reveals in CSS ----------
  const hoverRules: PageFacts["hoverRules"] = [];
  const scanRules = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (hoverRules.length > 50) return;
      const anyRule = rule as CSSRule & { cssRules?: CSSRuleList; selectorText?: string; style?: CSSStyleDeclaration };
      if (anyRule.cssRules && !anyRule.selectorText) {
        scanRules(anyRule.cssRules);
        continue;
      }
      const sel = anyRule.selectorText;
      if (!sel?.includes(":hover") || !anyRule.style) continue;
      // Only selectors where something *after* :hover is affected
      // (".menu:hover .submenu"), i.e. hovering reveals other content.
      for (const part of sel.split(",")) {
        const after = part.split(":hover")[1] ?? "";
        if (!/[\s>~+]\s*[^\s]/.test(after)) continue;
        const s = anyRule.style;
        const reveals =
          (s.display && s.display !== "none") ||
          s.visibility === "visible" ||
          (s.opacity !== "" && Number(s.opacity) > 0.5) ||
          (s.maxHeight && s.maxHeight !== "0px" && s.maxHeight !== "0");
        if (reveals) hoverRules.push({ selector: part.trim().slice(0, 160), property: s.display ? "display" : s.visibility ? "visibility" : s.opacity ? "opacity" : "max-height" });
      }
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      scanRules(sheet.cssRules);
    } catch {
      /* cross-origin stylesheet: cannot be read */
    }
  }

  // ---------- Moving regions ----------
  const movingRegions: PageFacts["movingRegions"] = [];
  if (st && args.observedMs > 0) {
    // Attribute mutations bubble up to the nearest reasonably sized container.
    const agg = new Map<Element, number>();
    for (const [el, n] of st.mutations) {
      if (!el.isConnected) continue;
      let c: Element | null = el;
      while (c?.parentElement && c.getBoundingClientRect().width < 200) c = c.parentElement;
      if (c) agg.set(c, (agg.get(c) ?? 0) + n);
    }
    for (const [el, n] of agg) {
      if (n < 3 || !visible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width * r.height < 20000) continue;
      const label = `${el.className} ${el.id} ${el.getAttribute("aria-roledescription") ?? ""} ${el.getAttribute("role") ?? ""}`.toLowerCase();
      const carouselLike = /carousel|slider|slick|swiper|splide|glide|slideshow|rotat|ticker|marquee/.test(label) || !!el.closest("[aria-roledescription=carousel]");
      const pauseCtl = Array.from(el.querySelectorAll("button,[role=button]")).some((b) =>
        /pause|stop|停止|一時停止/i.test(`${b.getAttribute("aria-label") ?? ""} ${(b as HTMLElement).innerText ?? ""}`),
      );
      movingRegions.push({ rect: toRect(r), selector: cssPath(el), mutations: n, carouselLike, hasPauseControl: pauseCtl });
    }
    movingRegions.sort((a, b) => b.mutations - a.mutations);
    movingRegions.splice(10);
  }

  // ---------- Overlays covering the first screen ----------
  const overlays: PageFacts["overlays"] = [];
  for (const el of Array.from(document.querySelectorAll("body *"))) {
    const cs = getComputedStyle(el);
    if (cs.position !== "fixed" && cs.position !== "sticky") continue;
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    const ix = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
    const iy = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    const coverage = (ix * iy) / (vw * vh);
    if (coverage < 0.15) continue;
    overlays.push({ rect: toRect(r), selector: cssPath(el), coverage, text: ((el as HTMLElement).innerText ?? "").replace(/\s+/g, " ").trim().slice(0, 200) });
  }

  let infiniteAnimations = 0;
  try {
    for (const a of document.getAnimations()) {
      const t = a.effect?.getTiming();
      if (t && t.iterations === Infinity && a.playState === "running") infiniteAnimations++;
    }
  } catch {
    /* older browsers */
  }

  const refresh = document.querySelector("meta[http-equiv=refresh i]")?.getAttribute("content");
  const refreshSecs = refresh ? Number.parseFloat(refresh) : null;
  const headings = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6"))
    .filter(visible)
    .slice(0, 80)
    .map((h) => ({ level: Number(h.tagName[1]), text: ((h as HTMLElement).innerText ?? "").trim().slice(0, 120) }));
  const landmarks = Array.from(document.querySelectorAll("header,nav,main,footer,aside,[role=banner],[role=navigation],[role=main],[role=contentinfo],[role=search]")).map(
    (e) => e.getAttribute("role") ?? e.tagName.toLowerCase(),
  );

  // Text inside the first viewport.
  const firstViewportText = texts
    .filter((t) => t.rect.y - sy < vh && t.rect.y + t.rect.h - sy > 0 && t.role !== "placeholder")
    .map((t) => t.text)
    .join(" ")
    .slice(0, 6000);

  return {
    url: location.href,
    finalUrl: location.href,
    title: document.title,
    lang: (document.documentElement.lang || "").toLowerCase(),
    viewport: { width: vw, height: vh },
    devicePixelRatio: window.devicePixelRatio,
    pageHeight: Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight ?? 0),
    pageWidth: Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth ?? 0),
    texts,
    targets,
    media,
    hoverRules,
    movingRegions,
    overlays,
    infiniteAnimations,
    metaRefreshSeconds: refreshSecs !== null && !Number.isNaN(refreshSecs) ? refreshSecs : null,
    viewportMeta: document.querySelector("meta[name=viewport]")?.getAttribute("content") ?? null,
    headings,
    landmarks,
    formFieldCount: document.querySelectorAll("input:not([type=hidden]),select,textarea").length,
    firstViewportText,
    capturedAt: new Date().toISOString(),
    truncated,
  };
}
