import { listViews, workspaceOf } from "@/lib/api";
import { unauthorized } from "@/lib/auth/session";
import { toExportRow } from "@/lib/export";
import { getRepository } from "@/lib/repository";

/**
 * Google Sheets sync (preview).
 *
 * Production wiring (see README → "Google Sheets"): authenticate with a service account
 * (GOOGLE_SERVICE_ACCOUNT_JSON), share the spreadsheet with its email, then call
 * `spreadsheets.values.append` with `valueInputOption=USER_ENTERED` for each approved row.
 * This endpoint returns exactly the rows that call would append.
 */
export async function POST(request: Request) {
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  const repo = getRepository(ws);
  const { googleSheets } = await repo.getIntegrations();
  const rows = (await listViews(ws)).filter((d) => d.status === "approved").map(toExportRow);

  await repo.addActivity({
    documentId: null,
    kind: "sheets",
    status: "simulated",
    title: `Prepared ${rows.length} rows for “${googleSheets.sheetName || "Sheet1"}”`,
    detail: "Google Sheets delivery is in preview. Nothing was sent to Google; download the rows as CSV instead.",
  });

  return Response.json({
    stub: true,
    spreadsheetId: googleSheets.spreadsheetId || null,
    sheetName: googleSheets.sheetName || "Sheet1",
    rowCount: rows.length,
    preview: rows.slice(0, 5),
  });
}
