/**
 * Which URLs age-anything will load, and which requests a loaded page may make.
 *
 * Threat model (research/reviews/security.md #1): in agent mode the URL comes
 * from an AI agent, and the agent may have read instructions planted in a page
 * it was testing. Without limits, it could open file:///…/.aws/credentials or a
 * cloud metadata endpoint and read the result back as "what the person sees".
 *
 * Policy:
 * - Top-level targets: http(s) always; file: only where the caller allows it
 *   (the CLI does, because a person typed the path; the MCP server allows only
 *   files inside its working directory). Every other scheme is refused.
 * - Every request a page makes (including redirects and script navigations) is
 *   checked by a route guard: link-local and cloud-metadata hosts are blocked,
 *   and file: requests outside the allowed folder are blocked.
 * - Loopback stays allowed: local dev servers are the main use case.
 *
 * Not covered: DNS names that resolve to internal addresses (DNS rebinding),
 * and other private-network hosts. Use --blocked-origins, or run agent mode
 * on a machine without access to sensitive internal services. docs/agents.md says so.
 */
import { relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { BrowserContext } from "playwright-core";

export interface UrlPolicy {
  /** Allow file: URLs. `true` = any file, a string = only inside that folder. */
  allowFile: boolean | string;
  /** Extra origins (scheme://host[:port]) to refuse. */
  blockedOrigins?: string[];
  /** If set, only these origins may be loaded as targets. */
  allowedOrigins?: string[];
}

const METADATA_HOSTS = new Set(["metadata.google.internal", "metadata", "metadata.azure.com", "instance-data", "instance-data.ec2.internal"]);

/** True for 169.254.0.0/16, fe80::/10, the AWS IPv6 metadata address, and well-known metadata names. */
export function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (METADATA_HOSTS.has(h)) return true;
  if (/^169\.254\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  if (/^fe[89ab][0-9a-f]?:/.test(h)) return true;
  if (h === "fd00:ec2::254") return true;
  // IPv4-mapped IPv6 forms of link-local, e.g. ::ffff:169.254.169.254 or ::ffff:a9fe:a9fe
  if (/^::ffff:(169\.254\.|a9fe:)/.test(h)) return true;
  return false;
}

function insideFolder(path: string, folder: string): boolean {
  const rel = relative(resolve(folder), resolve(path));
  return rel === "" || (!rel.startsWith("..") && !rel.startsWith(sep) && !/^[a-zA-Z]:/.test(rel));
}

export type UrlCheck = { ok: true; url: URL } | { ok: false; reason: string };

/** Check a URL the tool is asked to load as its target page. */
export function checkTarget(raw: string, policy: UrlPolicy): UrlCheck {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return { ok: false, reason: `Not a valid URL: ${raw.slice(0, 200)}` };
  }
  if (u.protocol === "file:") {
    if (!policy.allowFile) return { ok: false, reason: "Local files are not allowed here. Serve the page over http://localhost instead." };
    if (typeof policy.allowFile === "string") {
      let path: string;
      try {
        path = fileURLToPath(u);
      } catch {
        return { ok: false, reason: "Unsupported file URL." };
      }
      if (!insideFolder(path, policy.allowFile)) return { ok: false, reason: "Only files inside the current working folder can be opened." };
    }
    return { ok: true, url: u };
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return { ok: false, reason: `The ${u.protocol} scheme is not allowed; use http(s).` };
  if (u.username || u.password) return { ok: false, reason: "URLs with embedded credentials are not allowed (age-anything never logs in)." };
  if (isBlockedHost(u.hostname)) return { ok: false, reason: `${u.hostname} is a link-local or cloud-metadata address and is blocked.` };
  if (policy.blockedOrigins?.includes(u.origin)) return { ok: false, reason: `${u.origin} is in the blocked origins.` };
  if (policy.allowedOrigins?.length && !policy.allowedOrigins.includes(u.origin)) return { ok: false, reason: `${u.origin} is not in the allowed origins.` };
  return { ok: true, url: u };
}

/** Is a sub-request (image, script, redirect, navigation) from a loaded page allowed? */
export function allowRequest(raw: string, policy: UrlPolicy): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.protocol === "data:" || u.protocol === "blob:" || raw === "about:blank") return true;
  if (u.protocol === "file:") return checkTarget(raw, policy).ok;
  if (u.protocol !== "http:" && u.protocol !== "https:" && u.protocol !== "ws:" && u.protocol !== "wss:") return false;
  if (isBlockedHost(u.hostname)) return false;
  if (policy.blockedOrigins?.includes(u.origin)) return false;
  return true;
}

/** Install the request guard on a browser context. */
export async function guardContext(ctx: BrowserContext, policy: UrlPolicy): Promise<void> {
  await ctx.route("**/*", (route) => {
    if (allowRequest(route.request().url(), policy)) return route.fallback();
    return route.abort("blockedbyclient");
  });
}

export const CLI_POLICY: UrlPolicy = { allowFile: true };
