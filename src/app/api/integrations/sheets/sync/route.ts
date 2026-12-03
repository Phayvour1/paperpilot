import { listViews } from "@/lib/api";
import { toExportRow } from "@/lib/export";
import { getRepository } from "@/lib/repository";

/**
 * Google Sheets sync — documented stub.
 *
 * Production wiring (see README → "Google Sheets"): authenticate with a service account
 * (GOOGLE_SERVICE_ACCOUNT_JSON), share the spreadsheet with its email, then call
 * `spreadsheets.values.append` with `valueInputOption=USER_ENTERED` for each approved row.
 * This endpoint returns exactly the rows that call would append.
 */
export async function POST() {
  const repo = getRepository();
  const { googleSheets } = await repo.getIntegrations();
  const rows = (await listViews()).filter((d) => d.status === "approved").map(toExportRow);

  await repo.addActivity({
    documentId: null,
    kind: "sheets",
    status: "simulated",
    title: `Prepared ${rows.length} rows for “${googleSheets.sheetName || "Sheet1"}”`,
    detail: "Google Sheets is a documented stub in this demo — no data left the server.",
  });

  return Response.json({
    stub: true,
    spreadsheetId: googleSheets.spreadsheetId || null,
    sheetName: googleSheets.sheetName || "Sheet1",
    rowCount: rows.length,
    preview: rows.slice(0, 5),
  });
}
