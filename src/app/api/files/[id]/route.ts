import { connection } from "next/server";
import { jsonError, workspaceOf } from "@/lib/api";
import { unauthorized } from "@/lib/auth/session";
import { getRepository } from "@/lib/repository";
import { readDocumentFile } from "@/lib/storage";

/** Serve an uploaded original. Sample files are served statically from /public/samples. */
export async function GET(request: Request, ctx: RouteContext<"/api/files/[id]">) {
  await connection();
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  const { id } = await ctx.params;
  const doc = await getRepository(ws).getDocument(id);
  if (!doc) return jsonError("File not found.", 404);
  try {
    const data = await readDocumentFile(ws, doc);
    return new Response(new Uint8Array(data), {
      headers: {
        "content-type": doc.mimeType,
        "content-disposition": `inline; filename="${encodeURIComponent(doc.fileName)}"`,
        "cache-control": "private, max-age=3600",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return jsonError("File is no longer available.", 410);
  }
}
