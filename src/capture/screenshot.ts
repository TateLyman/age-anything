/**
 * Screenshot-only input: no DOM, so only the vision simulation and the
 * pixel-based checks can run. Useful for designs (Figma exports), native apps
 * and anything you can screenshot but not load in a browser.
 */
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import type { DeviceProfile } from "../science/devices.ts";
import { decodePng } from "../util/png.ts";
import type { Capture } from "./capture.ts";
import type { PageFacts } from "./facts.ts";

export async function captureFromPng(path: string, device: DeviceProfile, scale?: number): Promise<{ capture: Capture; scale: number }> {
  const buf = await readFile(path);
  if (buf[0] !== 0x89 || buf[1] !== 0x50) throw new Error(`${path} is not a PNG file. Export your screenshot as PNG.`);
  const img = decodePng(new Uint8Array(buf));
  // Guess the screenshot's scale (device px per CSS px) from its width.
  const s = scale ?? Math.max(1, Math.round(img.width / device.viewportCss.width));
  const facts: PageFacts = {
    url: `file://${basename(path)}`,
    finalUrl: `file://${basename(path)}`,
    title: basename(path),
    lang: "",
    viewport: { width: Math.round(img.width / s), height: Math.min(Math.round(img.height / s), device.viewportCss.height) },
    devicePixelRatio: s,
    pageHeight: img.height / s,
    pageWidth: img.width / s,
    texts: [],
    targets: [],
    media: [],
    hoverRules: [],
    movingRegions: [],
    overlays: [],
    infiniteAnimations: 0,
    metaRefreshSeconds: null,
    viewportMeta: null,
    headings: [],
    landmarks: [],
    formFieldCount: 0,
    firstViewportText: "",
    capturedAt: new Date().toISOString(),
    truncated: false,
  };
  return { capture: { facts, viewport: img, fullPage: img, fullPageCssHeight: img.height / s, scrollFrames: [], timings: {} }, scale: s };
}
