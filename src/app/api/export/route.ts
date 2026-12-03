import { listViews, jsonError } from "@/lib/api";
import { toCsv, toXlsx } from "@/lib/export";
import { getRepository } from "@/lib/repository";

/**
 * GET /api/export?format=csv|xlsx&scope=approved|all
 * Streams a real CSV or Excel workbook (Documents + Line items sheets).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const format = url.searchParams.get("format") ?? "csv";
  const scope = url.searchParams.get("scope") ?? "approved";
  if (format !== "csv" && format !== "xlsx") return jsonError("format must be csv or xlsx", 400);

  const docs = (await listViews()).filter((d) => d.extraction && (scope === "all" ? d.status !== "failed" : d.status === "approved"));
  const stamp = new Date().toISOString().slice(0, 10);
  const fileName = `paperpilot-${scope}-${stamp}.${format}`;

  await getRepository().addActivity({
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
