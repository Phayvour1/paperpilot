import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { config } from "./config";
import { database, ensureSchema } from "./db";
import type { DocumentRecord } from "./types";

const EXTENSIONS: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
};

const uploadsDir = (workspace: string) => path.join(config.dataDir, "uploads", workspace);
const uploadPath = (workspace: string, id: string, mimeType: string) => path.join(uploadsDir(workspace), `${id}${EXTENSIONS[mimeType] ?? ""}`);

/** Originals go to Postgres when hosted (every instance can read them) and to disk locally. */
export async function saveUpload(workspace: string, id: string, mimeType: string, data: Buffer) {
  const sql = database();
  if (sql) {
    await ensureSchema(sql);
    await sql`insert into paperpilot_files (id, workspace, mime_type, data) values (${id}, ${workspace}, ${mimeType}, ${data.toString("base64")})`;
    return;
  }
  await fs.mkdir(uploadsDir(workspace), { recursive: true });
  await fs.writeFile(uploadPath(workspace, id, mimeType), data);
}

/** Read the original bytes for a document. Bundled samples live in /public. */
export async function readDocumentFile(workspace: string, doc: DocumentRecord): Promise<Buffer> {
  if (doc.fileUrl.startsWith("/samples/")) {
    return fs.readFile(path.join(process.cwd(), "public", decodeURIComponent(doc.fileUrl)));
  }
  const sql = database();
  if (sql) {
    await ensureSchema(sql);
    const rows = (await sql`select data from paperpilot_files where id = ${doc.id} and workspace = ${workspace}`) as { data: string }[];
    if (!rows[0]) throw new Error("File not found");
    return Buffer.from(rows[0].data, "base64");
  }
  return fs.readFile(uploadPath(workspace, doc.id, doc.mimeType));
}

export async function deleteUpload(workspace: string, doc: DocumentRecord) {
  if (doc.fileUrl.startsWith("/samples/")) return;
  const sql = database();
  if (sql) {
    await sql`delete from paperpilot_files where id = ${doc.id} and workspace = ${workspace}`;
    return;
  }
  await fs.rm(uploadPath(workspace, doc.id, doc.mimeType), { force: true });
}

/** Cheap magic-byte sniffing so a renamed .exe can't masquerade as a PDF. */
export function sniffMimeType(data: Buffer): string | null {
  if (data.subarray(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
  if (data[0] === 0x89 && data.subarray(1, 4).toString("ascii") === "PNG") return "image/png";
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return "image/jpeg";
  if (data.subarray(0, 4).toString("ascii") === "RIFF" && data.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return null;
}
