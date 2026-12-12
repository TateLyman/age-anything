import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { absolutiseFontFaces } from "../../src/capture/calibration.ts";
import { allowRequest, checkTarget, isBlockedHost } from "../../src/capture/urlpolicy.ts";
import { DeadlineError, withDeadline } from "../../src/util/deadline.ts";

describe("URL policy (research/reviews/security.md #1)", () => {
  // Build the folder and its file URLs with Node's own path functions, so the same test means the
  // same thing on Windows (D:\work\project, file:///D:/work/project) and on macOS/Linux.
  const root = resolve("/work/project");
  const strict = { allowFile: root };
  const rootUrl = pathToFileURL(root).href;
  const outside = pathToFileURL(resolve("/etc/passwd")).href;
  it("allows http(s) and loopback dev servers", () => {
    expect(checkTarget("https://example.com/", strict).ok).toBe(true);
    expect(checkTarget("http://localhost:5173/", strict).ok).toBe(true);
    expect(checkTarget("http://127.0.0.1:3000/", strict).ok).toBe(true);
  });
  it("refuses other schemes, credentials and metadata hosts", () => {
    for (const u of ["javascript:alert(1)", "data:text/html,hi", "chrome://settings", "view-source:https://a.b", "ftp://x.y/", "https://user:pw@example.com/"]) {
      expect(checkTarget(u, strict).ok, u).toBe(false);
    }
    for (const h of ["169.254.169.254", "[fe80::1]", "metadata.google.internal", "[fd00:ec2::254]", "[::ffff:169.254.169.254]"]) {
      expect(checkTarget(`http://${h}/`, strict).ok, h).toBe(false);
    }
    expect(isBlockedHost("example.com")).toBe(false);
  });
  it("confines file: URLs to the allowed folder", () => {
    expect(checkTarget(`${rootUrl}/page.html`, strict).ok).toBe(true);
    expect(checkTarget(`${rootUrl}/../secret/.env`, strict).ok).toBe(false);
    expect(checkTarget(outside, strict).ok).toBe(false);
    expect(checkTarget(outside, { allowFile: false }).ok).toBe(false);
  });
  it("blocks sub-requests to metadata hosts and odd schemes, allows data: images", () => {
    expect(allowRequest("http://169.254.169.254/x", strict)).toBe(false);
    expect(allowRequest("chrome-extension://abc/x.js", strict)).toBe(false);
    expect(allowRequest("data:image/png;base64,AAAA", strict)).toBe(true);
    expect(allowRequest("https://cdn.example.com/a.css", strict)).toBe(true);
  });
});

describe("calibration fonts cannot carry other CSS (security.md #3)", () => {
  it("keeps only @font-face blocks and makes URLs absolute", () => {
    const css = '@font-face{font-family:X;src:url(f.woff2)} div{font-size:4px!important} @font-face{font-family:Y;src:url("javascript:alert(1)")}';
    const out = absolutiseFontFaces(css, "https://a.example/css/site.css");
    expect(out).toHaveLength(2);
    expect(out[0]).toContain('url("https://a.example/css/f.woff2")');
    expect(out.join("")).not.toContain("font-size:4px");
    expect(out[1]).toContain("none");
  });
});

describe("deadlines (security.md #4)", () => {
  it("rejects a promise that never settles", async () => {
    await expect(withDeadline(new Promise(() => {}), 20, "test")).rejects.toBeInstanceOf(DeadlineError);
  });
  it("passes results through", async () => {
    await expect(withDeadline(Promise.resolve(3), 1000, "test")).resolves.toBe(3);
  });
});
