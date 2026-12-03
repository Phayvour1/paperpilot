import "server-only";
import { nanoid } from "nanoid";
import { toView } from "./checks";
import { getRepository } from "./repository";
import type { DocumentRecord, DocumentView } from "./types";

export function jsonError(message: string, status: number, extra?: Record<string, unknown>) {
  return Response.json({ error: message, ...extra }, { status });
}

export async function listViews(): Promise<DocumentView[]> {
  const all = await getRepository().listDocuments();
  return all.map((d) => toView(d, all));
}

export async function getView(id: string): Promise<DocumentView | null> {
  const all = await getRepository().listDocuments();
  const doc = all.find((d) => d.id === id);
  return doc ? toView(doc, all) : null;
}

export function newDocumentRecord(input: Pick<DocumentRecord, "fileName" | "mimeType" | "sizeBytes" | "pageCount" | "sampleId"> & { id?: string; fileUrl?: string }): DocumentRecord {
  const id = input.id ?? `doc_${nanoid(12)}`;
  const now = new Date().toISOString();
  return {
    id,
    fileName: input.fileName,
    fileUrl: input.fileUrl ?? `/api/files/${id}`,
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes,
    pageCount: input.pageCount,
    uploadedAt: now,
    updatedAt: now,
    status: "queued",
    stage: "uploading",
    error: null,
    sampleId: input.sampleId,
    extraction: null,
    reviewedAt: null,
    reviewNote: null,
  };
}
