import "server-only";
import { config } from "./config";

/**
 * Sliding-window rate limiter keyed by client IP.
 * In-memory is enough for a single instance; swap for Upstash/Redis when scaling out.
 */
const globalForLimiter = globalThis as unknown as { __paperpilotHits?: Map<string, number[]> };
const hits = (globalForLimiter.__paperpilotHits ??= new Map());

export function clientIp(headers: Headers) {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "local";
}

export function takeTokens(key: string, count: number) {
  const now = Date.now();
  const windowMs = config.rateWindowMinutes * 60_000;
  const recent = (hits.get(key) ?? []).filter((t: number) => now - t < windowMs);
  if (recent.length + count > config.rateLimitPerWindow) {
    const retryAfterSec = Math.ceil((windowMs - (now - (recent[0] ?? now))) / 1000);
    hits.set(key, recent);
    return { ok: false as const, retryAfterSec, remaining: Math.max(0, config.rateLimitPerWindow - recent.length) };
  }
  for (let i = 0; i < count; i++) recent.push(now);
  hits.set(key, recent);
  return { ok: true as const, remaining: config.rateLimitPerWindow - recent.length };
}
