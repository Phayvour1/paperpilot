import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Stateless session token: base64url(JSON payload) + "." + HMAC-SHA256.
 * Free of Next.js imports so proxy.ts and route handlers can both use it.
 */
export const SESSION_COOKIE = "pp_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export type SessionPayload = {
  /** User id, or the id of a throwaway sample workspace. */
  sub: string;
  name: string;
  company: string;
  /** Every query is scoped to this id. */
  workspace: string;
  sample?: boolean;
  exp: number;
};

let derived: string | undefined;

/**
 * AUTH_SECRET if set. Otherwise a key derived from the database connection
 * string, which is already a server-only secret on any real deployment.
 * The constant fallback only applies to local runs with no database.
 */
function secret() {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  const databaseUrl = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (databaseUrl) {
    derived ??= createHmac("sha256", databaseUrl).update("paperpilot-session-key-v1").digest("base64url");
    return derived;
  }
  return "paperpilot-local-secret-change-me";
}

function sign(body: string) {
  return createHmac("sha256", secret()).update(body).digest("base64url");
}

export function encodeSession(payload: SessionPayload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function decodeSession(token: string | undefined): SessionPayload | undefined {
  if (!token) return undefined;
  const [body, signature] = token.split(".");
  if (!body || !signature) return undefined;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return undefined;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (typeof payload.exp !== "number" || payload.exp * 1000 < Date.now()) return undefined;
    if (typeof payload.workspace !== "string" || !/^[\w-]{3,64}$/.test(payload.workspace)) return undefined;
    return payload;
  } catch {
    return undefined;
  }
}
