/**
 * Viewing situations. The same page looks very different on a phone held at
 * 32 cm and on a monitor at 60 cm, because what matters to the eye is the
 * *visual angle* of each detail, not its size in CSS pixels.
 *
 *   visual angle (degrees) = 2·atan(size / (2·distance)) ≈ 57.3 · size / distance
 *
 * Each profile therefore records the physical size of one CSS pixel and the
 * viewing distance. Sources are in SCIENCE.md §Devices; values marked
 * "typical" are representative devices, not population averages.
 */

export interface DeviceProfile {
  id: string;
  kind: "desktop" | "laptop" | "phone" | "tablet";
  label: { en: string; ja: string };
  viewportCss: { width: number; height: number };
  /** Device pixels per CSS px used when capturing screenshots. */
  captureScale: number;
  /** Physical size of one CSS pixel on the real device, millimetres. */
  mmPerCssPx: number;
  /** Typical eye-to-screen distance, centimetres. */
  viewingDistanceCm: number;
  /** Peak white luminance of the display, cd/m². */
  displayWhiteCdM2: number;
  /** Primary input: affects the motor model. */
  input: "mouse" | "touch";
  sourceKeys: string[];
}

/** Pixels (in the *captured* image) per degree of visual angle. */
export function pixelsPerDegree(d: DeviceProfile, distanceCm = d.viewingDistanceCm): number {
  const mmPerDeg = 2 * distanceCm * 10 * Math.tan((0.5 * Math.PI) / 180);
  return (mmPerDeg / d.mmPerCssPx) * d.captureScale;
}

/** Convert a size in CSS px to arcminutes of visual angle. */
export function cssPxToArcmin(px: number, d: DeviceProfile, distanceCm = d.viewingDistanceCm): number {
  const mm = px * d.mmPerCssPx;
  return ((2 * Math.atan(mm / (2 * distanceCm * 10)) * 180) / Math.PI) * 60;
}

export function cssPxToMm(px: number, d: DeviceProfile): number {
  return px * d.mmPerCssPx;
}

export const DEVICES: Record<string, DeviceProfile> = {
  desktop: {
    id: "desktop",
    kind: "desktop",
    label: { en: '24" monitor at 60 cm', ja: "24インチ画面・60cm" },
    viewportCss: { width: 1280, height: 800 },
    captureScale: 1,
    // 24-inch 1920×1080 panel: 531.4 mm / 1920 px = 0.2768 mm per pixel,
    // shown at 100% zoom (1 CSS px = 1 device px). Representative.
    mmPerCssPx: 0.2768,
    viewingDistanceCm: 60,
    displayWhiteCdM2: 250,
    input: "mouse",
    sourceKeys: ["devices-monitor-geometry", "viewing-distance-desktop"],
  },
  laptop: {
    id: "laptop",
    kind: "laptop",
    label: { en: '14" laptop at 50 cm', ja: "14インチノートPC・50cm" },
    viewportCss: { width: 1280, height: 800 },
    captureScale: 1,
    // 14-inch 2560×1600 panel at 200% scaling → 1280 CSS px over 301.6 mm.
    mmPerCssPx: 0.2356,
    viewingDistanceCm: 50,
    displayWhiteCdM2: 300,
    input: "mouse",
    sourceKeys: ["devices-monitor-geometry", "viewing-distance-desktop"],
  },
  phone: {
    id: "phone",
    kind: "phone",
    label: { en: "Phone held at 32 cm", ja: "スマホ・32cm" },
    viewportCss: { width: 390, height: 844 },
    // Real phones are 3×; 2× already gives ~1 arcmin pixels at 32 cm, finer
    // than an 80-year-old's acuity, at less than half the processing cost.
    captureScale: 2,
    // 6.1-inch phone: ~64.8 mm wide screen / 390 CSS px = 0.166 mm.
    mmPerCssPx: 0.166,
    viewingDistanceCm: 32,
    displayWhiteCdM2: 500,
    input: "touch",
    sourceKeys: ["devices-phone-geometry", "viewing-distance-phone"],
  },
  tablet: {
    id: "tablet",
    kind: "tablet",
    label: { en: "Tablet at 40 cm", ja: "タブレット・40cm" },
    viewportCss: { width: 820, height: 1180 },
    captureScale: 2,
    // 10.9-inch tablet: 2360 px at 264 ppi, 2× → 0.1924 mm per CSS px.
    mmPerCssPx: 0.1924,
    viewingDistanceCm: 40,
    displayWhiteCdM2: 500,
    input: "touch",
    sourceKeys: ["devices-phone-geometry", "viewing-distance-phone"],
  },
};
