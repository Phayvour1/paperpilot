import { after } from "next/server";
import { jsonError, workspaceOf } from "@/lib/api";
import { unauthorized } from "@/lib/auth/session";
import { isLiveMode } from "@/lib/config";
import { processDocuments } from "@/lib/extraction/pipeline";
import { clientIp, takeTokens } from "@/lib/rate-limit";
import { getRepository } from "@/lib/repository";

export const maxDuration = 300;

/** Re-run extraction for a single document (e.g. after a failure). */
export async function POST(request: Request, ctx: RouteContext<"/api/documents/[id]/retry">) {
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  const { id } = await ctx.params;
  if (isLiveMode()) {
    const limit = takeTokens(`extract:${clientIp(request.headers)}`, 1);
    if (!limit.ok) return jsonError("Upload limit reached. Try again shortly.", 429);
  }
  const doc = await getRepository(ws).updateDocument(id, (d) => ({ ...d, status: "queued", stage: "uploading", error: null }));
  if (!doc) return jsonError("Document not found.", 404);
  after(() => processDocuments(ws, [id]));
  return Response.json({ ok: true }, { status: 202 });
}
