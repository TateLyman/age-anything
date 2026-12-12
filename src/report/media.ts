/**
 * Media composer: side-by-side PNG, animated GIF and MP4 video.
 *
 * We use the headless browser we already have as a rendering engine:
 *   - <canvas> draws frames and labels with real fonts (including Japanese),
 *   - WebCodecs + Mediabunny encode H.264 MP4 in the browser itself,
 * so the CLI needs no ffmpeg or native image libraries on any OS.
 *
 * WebCodecs only exists in a "secure context", so the composer page is served
 * from an https:// origin that Playwright intercepts locally
 * (https://age-anything.invalid/ — the .invalid TLD can never resolve, so
 * nothing ever leaves the machine).
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import gifenc from "gifenc";
import type { Browser } from "playwright-core";
import type { RgbaImage } from "../sim/image.ts";
import { encodePng } from "../util/png.ts";

const { GIFEncoder, applyPalette, quantize } = gifenc;
const ORIGIN = "https://age-anything.invalid";

export interface FramePair {
  you: RgbaImage;
  aged: RgbaImage;
}

export interface MediaLabels {
  you: string;
  aged: string;
  caption?: string;
}

export interface MediaOutputs {
  sideBySidePng: Uint8Array;
  gif?: Uint8Array;
  mp4?: Uint8Array;
  /** Why the MP4 is missing, if it is (e.g. no H.264 encoder on this OS). */
  mp4Error?: string;
}

function mediabunnyBundle(): string {
  const require = createRequire(import.meta.url);
  // The package's export map hides package.json, so locate the bundle
  // relative to the CommonJS entry point (…/dist/bundles/mediabunny.*.cjs).
  const entry = require.resolve("mediabunny");
  return readFileSync(join(dirname(entry), "mediabunny.min.mjs"), "utf8");
}

const COMPOSER_HTML = `<!doctype html><meta charset="utf-8"><title>age-anything media</title>
<script type="module">
import * as MB from "${ORIGIN}/mediabunny.mjs";
window.MB = MB;
window.ready = true;
</script>`;

/**
 * Compose media from pairs of frames (normal vs simulated). Frames are
 * scaled to `width` px wide per panel.
 */
export async function composeMedia(
  browser: Browser,
  pairs: FramePair[],
  labels: MediaLabels,
  opts: { panelWidth?: number; gif?: boolean; mp4?: boolean; fps?: number } = {},
): Promise<MediaOutputs> {
  const ctx = await browser.newContext({ viewport: { width: 800, height: 600 } });
  const page = await ctx.newPage();
  const files = new Map<string, { body: Buffer | string; type: string }>();
  files.set("/", { body: COMPOSER_HTML, type: "text/html" });
  files.set("/mediabunny.mjs", { body: mediabunnyBundle(), type: "text/javascript" });
  pairs.forEach((p, i) => {
    files.set(`/f/${i}/you.png`, { body: Buffer.from(encodePng(p.you)), type: "image/png" });
    files.set(`/f/${i}/aged.png`, { body: Buffer.from(encodePng(p.aged)), type: "image/png" });
  });
  await page.route(`${ORIGIN}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    const f = files.get(path);
    if (!f) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ status: 200, contentType: f.type, body: f.body });
  });
  await page.goto(`${ORIGIN}/`);
  await page.waitForFunction(() => (window as unknown as { ready?: boolean }).ready === true, null, { timeout: 15000 });

  const panelWidth = opts.panelWidth ?? 640;
  const result = await page.evaluate(
    async ({ n, labels, panelWidth, wantGif, wantMp4, fps }) => {
      const load = (src: string) =>
        new Promise<HTMLImageElement>((res, rej) => {
          const im = new Image();
          im.onload = () => res(im);
          im.onerror = rej;
          im.src = src;
        });
      const frames: { you: HTMLImageElement; aged: HTMLImageElement }[] = [];
      for (let i = 0; i < n; i++) frames.push({ you: await load(`/f/${i}/you.png`), aged: await load(`/f/${i}/aged.png`) });
      const first = frames[0]!;
      const scale = panelWidth / first.you.naturalWidth;
      const ph = Math.round(first.you.naturalHeight * scale);
      const gap = 16;
      const header = 56;
      const footer = labels.caption ? 40 : 12;

      // ---- Side-by-side still (first frame) ----
      const sbs = document.createElement("canvas");
      sbs.width = panelWidth * 2 + gap * 3;
      sbs.height = ph + header + footer;
      const g = sbs.getContext("2d")!;
      const font = '600 26px system-ui, "Segoe UI", "Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif';
      const drawPanels = (c: CanvasRenderingContext2D, you: HTMLImageElement, aged: HTMLImageElement) => {
        c.fillStyle = "#111";
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
        c.drawImage(you, gap, header, panelWidth, ph);
        c.drawImage(aged, gap * 2 + panelWidth, header, panelWidth, ph);
        c.fillStyle = "#fff";
        c.font = font;
        c.textBaseline = "middle";
        c.fillText(labels.you, gap, header / 2);
        c.fillText(labels.aged, gap * 2 + panelWidth, header / 2);
        if (labels.caption) {
          c.font = '400 18px system-ui, "Segoe UI", "Hiragino Sans", "Noto Sans JP", sans-serif';
          c.fillStyle = "#ddd";
          c.fillText(labels.caption, gap, header + ph + footer / 2 + 2);
        }
      };
      drawPanels(g, first.you, first.aged);
      const sbsBlob: Blob = await new Promise((r) => sbs.toBlob((b) => r(b!), "image/png"));
      const toB64 = async (b: Blob) => {
        const buf = new Uint8Array(await b.arrayBuffer());
        let s = "";
        for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
        return btoa(s);
      };

      // ---- Animated "wipe": the single panel crossfades from you -> aged.
      // A single-panel animation reads better at small sizes (social media)
      // than a side-by-side, so GIF/MP4 use it; the still uses side-by-side.
      const anim = document.createElement("canvas");
      anim.width = panelWidth;
      anim.height = ph + header;
      // H.264 needs even dimensions.
      anim.width -= anim.width % 2;
      anim.height -= anim.height % 2;
      const a = anim.getContext("2d", { willReadFrequently: true })!;
      const steps: { frame: number; mix: number; label: string; holdMs: number }[] = [];
      for (let i = 0; i < n; i++) {
        steps.push({ frame: i, mix: 0, label: labels.you, holdMs: 900 });
        for (let t = 1; t <= 6; t++) steps.push({ frame: i, mix: t / 6, label: labels.aged, holdMs: 70 });
        steps.push({ frame: i, mix: 1, label: labels.aged, holdMs: 1400 });
      }
      const drawAnim = (s: (typeof steps)[number]) => {
        const f = frames[s.frame]!;
        a.globalAlpha = 1;
        a.fillStyle = "#111";
        a.fillRect(0, 0, anim.width, anim.height);
        a.drawImage(f.you, 0, header, panelWidth, ph);
        a.globalAlpha = s.mix;
        a.drawImage(f.aged, 0, header, panelWidth, ph);
        a.globalAlpha = 1;
        a.fillStyle = "#fff";
        a.font = font;
        a.textBaseline = "middle";
        a.fillText(s.mix < 0.5 ? labels.you : labels.aged, 14, header / 2);
      };
      const gifFrames: { data: string; delay: number }[] = [];
      if (wantGif) {
        for (const s of steps) {
          drawAnim(s);
          const d = a.getImageData(0, 0, anim.width, anim.height).data;
          let str = "";
          for (let i = 0; i < d.length; i += 0x8000) str += String.fromCharCode(...d.subarray(i, i + 0x8000));
          gifFrames.push({ data: btoa(str), delay: s.holdMs });
        }
      }
      let mp4: string | undefined;
      let mp4Error: string | undefined;
      if (wantMp4) {
        try {
          // biome-ignore lint/suspicious/noExplicitAny: bundle loaded at runtime
          const MB = (window as any).MB;
          const output = new MB.Output({ format: new MB.Mp4OutputFormat({ fastStart: "in-memory" }), target: new MB.BufferTarget() });
          const src = new MB.CanvasSource(anim, { codec: "avc", bitrate: MB.QUALITY_HIGH });
          output.addVideoTrack(src, { frameRate: fps });
          await output.start();
          let ts = 0;
          for (const s of steps) {
            drawAnim(s);
            const frameCount = Math.max(1, Math.round((s.holdMs / 1000) * fps));
            for (let k = 0; k < frameCount; k++) {
              await src.add(ts, 1 / fps);
              ts += 1 / fps;
            }
          }
          await output.finalize();
          mp4 = await toB64(new Blob([output.target.buffer]));
        } catch (e) {
          mp4Error = String(e);
        }
      }
      return { sbs: await toB64(sbsBlob), gifFrames, w: anim.width, h: anim.height, mp4, mp4Error };
    },
    { n: pairs.length, labels, panelWidth, wantGif: opts.gif ?? true, wantMp4: opts.mp4 ?? true, fps: opts.fps ?? 30 },
  );
  await ctx.close();

  const out: MediaOutputs = { sideBySidePng: Buffer.from(result.sbs, "base64") };
  if (result.gifFrames.length) {
    const enc = GIFEncoder();
    for (const f of result.gifFrames) {
      const rgba = new Uint8Array(Buffer.from(f.data, "base64"));
      const palette = quantize(rgba, 256);
      enc.writeFrame(applyPalette(rgba, palette), result.w, result.h, { palette, delay: f.delay });
    }
    enc.finish();
    out.gif = enc.bytes();
  }
  if (result.mp4) out.mp4 = Buffer.from(result.mp4, "base64");
  else if (result.mp4Error) out.mp4Error = result.mp4Error;
  return out;
}
