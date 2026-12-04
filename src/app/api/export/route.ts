import { jsonError, listViews, workspaceOf } from "@/lib/api";
import { unauthorized } from "@/lib/auth/session";
import { toCsv, toXlsx } from "@/lib/export";
import { getRepository } from "@/lib/repository";

/**
 * GET /api/export?format=csv|xlsx&scope=approved|all
 * Streams a real CSV or Excel workbook (Documents + Line items sheets).
 */
export async function GET(request: Request) {
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  const url = new URL(request.url);
  const format = url.searchParams.get("format") ?? "csv";
  const scope = url.searchParams.get("scope") ?? "approved";
  if (format !== "csv" && format !== "xlsx") return jsonError("format must be csv or xlsx", 400);

  const docs = (await listViews(ws)).filter((d) => d.extraction && (scope === "all" ? d.status !== "failed" : d.status === "approved"));
  const stamp = new Date().toISOString().slice(0, 10);
  const fileName = `paperpilot-${scope}-${stamp}.${format}`;

  await getRepository(ws).addActivity({
    documentId: null,
    kind: "export",
    status: "success",
    title: `Exported ${docs.length} document${docs.length === 1 ? "" : "s"} to ${format.toUpperCase()}`,
    detail: `${scope === "all" ? "All extracted" : "Approved"} documents · ${fileName}`,
  });

  if (format === "csv") {
    return new Response(toCsv(docs), {
      headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${fileName}"` },
    });
  }
  const buffer = await toXlsx(docs);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": `attachment; filename="${fileName}"`,
    },
  });
}
