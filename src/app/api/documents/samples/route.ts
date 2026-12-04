import { promises as fs } from "node:fs";
import path from "node:path";
import { after } from "next/server";
import { z } from "zod";
import { jsonError, newDocumentRecord, workspaceOf } from "@/lib/api";
import { unauthorized } from "@/lib/auth/session";
import { isLiveMode } from "@/lib/config";
import { processDocuments } from "@/lib/extraction/pipeline";
import { clientIp, takeTokens } from "@/lib/rate-limit";
import { getRepository } from "@/lib/repository";
import { FEATURED_SAMPLES, sampleFileUrl } from "@/lib/samples/catalog";

export const maxDuration = 300;

const Body = z.object({ sampleIds: z.array(z.string()).max(20).optional() });

/** Queue bundled sample documents for extraction (the "Load sample documents" button). */
export async function GET() {
  return Response.json({
    samples: FEATURED_SAMPLES.map((s) => ({ id: s.id, fileName: s.fileName, docType: s.docType, blurb: s.blurb, url: sampleFileUrl(s), format: s.format })),
  });
}

export async function POST(request: Request) {
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  const parsed = Body.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return jsonError("Invalid request body.", 400);

  const wanted = parsed.data.sampleIds;
  const samples = wanted ? FEATURED_SAMPLES.filter((s) => wanted.includes(s.id)) : FEATURED_SAMPLES;
  if (samples.length === 0) return jsonError("No matching samples.", 404);

  // Live mode spends real tokens, so samples count against the same rate limit as uploads.
  if (isLiveMode()) {
    const limit = takeTokens(`extract:${clientIp(request.headers)}`, samples.length);
    if (!limit.ok) return jsonError(`Upload limit reached. Try again in ${Math.ceil(limit.retryAfterSec / 60)} min.`, 429);
  }

  const records = await Promise.all(
    samples.map(async (s) => {
      const stat = await fs.stat(path.join(process.cwd(), "public", sampleFileUrl(s))).catch(() => null);
      return newDocumentRecord({
        fileName: s.fileName,
        fileUrl: sampleFileUrl(s),
        mimeType: s.format === "pdf" ? "application/pdf" : "image/png",
        sizeBytes: stat?.size ?? 0,
        pageCount: 1,
        sampleId: s.id,
      });
    }),
  );
  await getRepository(ws).createDocuments(records);
  after(() => processDocuments(ws, records.map((r) => r.id)));
  return Response.json({ created: records.map((r) => r.id) }, { status: 202 });
}
