import "server-only";
import { createHmac } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export interface DeliveryResult {
  ok: boolean;
  status: number | null;
  durationMs: number;
  responseSnippet: string;
  error?: string;
}

function isPrivateAddress(ip: string) {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return isPrivateAddress(v.slice(7));
    return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80");
  }
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 10 ||
    a === 127 ||
    a === 0 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}

/**
 * Guard against SSRF: only http(s), and (in production) never internal addresses.
 * Local development may target localhost so you can test with a local listener.
 */
export async function assertSafeUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Enter a full URL, e.g. https://hooks.zapier.com/…");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Only http(s) URLs are allowed.");
  if (process.env.NODE_ENV !== "production" || process.env.ALLOW_PRIVATE_WEBHOOKS === "1") return url;

  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true })).map((r) => r.address);
  if (addresses.some(isPrivateAddress)) throw new Error("Webhook URLs must point to a public address.");
  return url;
}

/** POST JSON with an HMAC-SHA256 signature header and a hard timeout. */
export async function deliverJson(rawUrl: string, payload: unknown, opts: { secret?: string; event: string }): Promise<DeliveryResult> {
  const started = Date.now();
  try {
    const url = await assertSafeUrl(rawUrl);
    const body = JSON.stringify(payload);
    const headers: Record<string, string> = {
      "content-type": "application/json",
      "user-agent": "PaperPilot-Webhooks/1.0",
      "x-paperpilot-event": opts.event,
    };
    if (opts.secret) headers["x-paperpilot-signature"] = `sha256=${createHmac("sha256", opts.secret).update(body).digest("hex")}`;

    const res = await fetch(url, { method: "POST", headers, body, signal: AbortSignal.timeout(8000), redirect: "manual" });
    const text = (await res.text()).slice(0, 300);
    return { ok: res.ok, status: res.status, durationMs: Date.now() - started, responseSnippet: text };
  } catch (error) {
    const message = error instanceof Error ? (error.name === "TimeoutError" ? "Timed out after 8s" : error.message) : "Unknown error";
    return { ok: false, status: null, durationMs: Date.now() - started, responseSnippet: "", error: message };
  }
}
