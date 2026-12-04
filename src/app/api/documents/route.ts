import { createHash } from "node:crypto";
import { connection, after } from "next/server";
import { PDFDocument } from "pdf-lib";
import { jsonError, listViews, newDocumentRecord, workspaceOf } from "@/lib/api";
import { unauthorized } from "@/lib/auth/session";
import { appStatus, config, isLiveMode } from "@/lib/config";
import { processDocuments } from "@/lib/extraction/pipeline";
import { clientIp, takeTokens } from "@/lib/rate-limit";
import { getRepository } from "@/lib/repository";
import sampleHashes from "@/lib/samples/hashes.json";
import { saveUpload, sniffMimeType } from "@/lib/storage";
import type { DocumentRecord } from "@/lib/types";

export const maxDuration = 300;

export async function GET(request: Request) {
  await connection();
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  return Response.json({ documents: await listViews(ws), status: appStatus() });
}

/** Multipart upload: validates type, size, page count and rate limit, then queues extraction. */
export async function POST(request: Request) {
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  const form = await request.formData().catch(() => null);
  const files = (form?.getAll("files") ?? []).filter((f): f is File => f instanceof File);
  if (files.length === 0) return jsonError("Attach at least one file in the `files` field.", 400);
  if (files.length > config.maxFilesPerUpload) return jsonError(`Upload at most ${config.maxFilesPerUpload} files at a time.`, 400);

  const limit = takeTokens(`extract:${clientIp(request.headers)}`, files.length);
  if (!limit.ok) {
    return jsonError(`Upload limit reached. Try again in ${Math.ceil(limit.retryAfterSec / 60)} min.`, 429, { retryAfterSec: limit.retryAfterSec });
  }

  const records: DocumentRecord[] = [];
  const rejected: { fileName: string; reason: string }[] = [];
  const hashes = sampleHashes as Record<string, string>;

  for (const file of files) {
    if (file.size > config.maxFileMb * 1024 * 1024) {
      rejected.push({ fileName: file.name, reason: `Larger than ${config.maxFileMb} MB` });
      continue;
    }
    const data = Buffer.from(await file.arrayBuffer());
    const mimeType = sniffMimeType(data);
    if (!mimeType) {
      rejected.push({ fileName: file.name, reason: "Unsupported file type. Use PDF, PNG, JPG or WebP" });
      continue;
    }

    let pageCount: number | null = 1;
    if (mimeType === "application/pdf") {
      try {
        pageCount = (await PDFDocument.load(data, { ignoreEncryption: true, updateMetadata: false })).getPageCount();
      } catch {
        rejected.push({ fileName: file.name, reason: "Could not read this PDF" });
        continue;
      }
      if (pageCount > config.maxPdfPages) {
        rejected.push({ fileName: file.name, reason: `More than ${config.maxPdfPages} pages` });
        continue;
      }
    }

    const sha = createHash("sha256").update(data).digest("hex");
    const record = newDocumentRecord({ fileName: file.name, mimeType, sizeBytes: file.size, pageCount, sampleId: hashes[sha] ?? null });
    await saveUpload(ws, record.id, mimeType, data);
    records.push(record);
  }

  if (records.length) {
    await getRepository(ws).createDocuments(records);
    after(() => processDocuments(ws, records.map((r) => r.id)));
  }

  return Response.json(
    { created: records.map((r) => r.id), rejected, mode: isLiveMode() ? "live" : "demo" },
    { status: records.length ? 202 : 400 },
  );
}
