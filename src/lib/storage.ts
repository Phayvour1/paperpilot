import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { config } from "./config";
import type { DocumentRecord } from "./types";

const EXTENSIONS: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
};

const uploadsDir = () => path.join(config.dataDir, "uploads");

export function uploadPath(id: string, mimeType: string) {
  return path.join(uploadsDir(), `${id}${EXTENSIONS[mimeType] ?? ""}`);
}

export async function saveUpload(id: string, mimeType: string, data: Buffer) {
  await fs.mkdir(uploadsDir(), { recursive: true });
  await fs.writeFile(uploadPath(id, mimeType), data);
}

/** Read the original bytes for a document — uploads live in the data dir, samples in /public. */
export async function readDocumentFile(doc: DocumentRecord): Promise<Buffer> {
  if (doc.fileUrl.startsWith("/samples/")) {
    return fs.readFile(path.join(process.cwd(), "public", decodeURIComponent(doc.fileUrl)));
  }
  return fs.readFile(uploadPath(doc.id, doc.mimeType));
}

/** Cheap magic-byte sniffing so a renamed .exe can't masquerade as a PDF. */
export function sniffMimeType(data: Buffer): string | null {
  if (data.subarray(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
  if (data[0] === 0x89 && data.subarray(1, 4).toString("ascii") === "PNG") return "image/png";
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return "image/jpeg";
  if (data.subarray(0, 4).toString("ascii") === "RIFF" && data.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return null;
}
