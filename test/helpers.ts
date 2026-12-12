import type { PageFacts, Target } from "../src/capture/facts.ts";

export function emptyFacts(): PageFacts {
  return {
    url: "test://",
    finalUrl: "test://",
    title: "t",
    lang: "en",
    viewport: { width: 390, height: 844 },
    devicePixelRatio: 2,
    pageHeight: 844,
    pageWidth: 390,
    texts: [],
    targets: [],
    media: [],
    hoverRules: [],
    movingRegions: [],
    overlays: [],
    infiniteAnimations: 0,
    metaRefreshSeconds: null,
    viewportMeta: "width=device-width, initial-scale=1",
    headings: [],
    landmarks: [],
    formFieldCount: 0,
    firstViewportText: "",
    capturedAt: "",
    truncated: false,
  };
}

export function button(id: number, x: number, y: number, w: number, h: number, name = `B${id}`): Target {
  return {
    id,
    rect: { x, y, w, h },
    fragments: [],
    tag: "button",
    role: "button",
    name,
    visibleText: name,
    iconOnly: false,
    listeners: ["click"],
    draggable: false,
    inline: false,
    underlined: false,
    hasVisualAffordance: true,
    selector: `#b${id}`,
    inViewport: true,
    disabled: false,
  };
}
