import "server-only";
import ExcelJS from "exceljs";
import { flagLabels } from "./checks";
import { stringField, numericField } from "./fields";
import type { DocumentView } from "./types";
import { DOC_TYPE_LABELS } from "./types";

export interface ExportRow {
  id: string;
  file_name: string;
  document_type: string;
  vendor: string;
  document_number: string;
  issue_date: string;
  due_date: string;
  currency: string;
  subtotal: number | null;
  tax: number | null;
  total: number | null;
  category: string;
  status: string;
  confidence: number | null;
  flags: string;
  reviewed_at: string;
}

export function toExportRow(doc: DocumentView): ExportRow {
  const x = doc.extraction;
  const fields = x?.fields ?? [];
  return {
    id: doc.id,
    file_name: doc.fileName,
    document_type: doc.summary.docType ? DOC_TYPE_LABELS[doc.summary.docType] : "",
    vendor: doc.summary.vendor ?? "",
    document_number: doc.summary.documentNumber ?? "",
    issue_date: doc.summary.issueDate ?? "",
    due_date: stringField(fields, "dueDate") ?? "",
    currency: doc.summary.currency ?? "",
    subtotal: numericField(fields, "subtotal"),
    tax: numericField(fields, "tax"),
    total: doc.summary.total,
    category: doc.summary.category ?? "",
    status: doc.status,
    confidence: doc.checks?.overallConfidence ?? null,
    flags: flagLabels(doc.checks).join("; "),
    reviewed_at: doc.reviewedAt ?? "",
  };
}

/** Webhook / Slack / Sheets payload for a single document. */
export function toPayload(doc: DocumentView) {
  return {
    ...toExportRow(doc),
    line_items: (doc.extraction?.lineItems ?? []).map(({ description, date, quantity, unitPrice, amount }) => ({
      description,
      date: date ?? null,
      quantity,
      unit_price: unitPrice,
      amount,
    })),
    file_url: doc.fileUrl,
  };
}

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const s = String(value);
  // Neutralise spreadsheet formula injection, then quote if needed.
  const safe = /^[=+\-@\t\r]/.test(s) && !/^-?\d/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(docs: DocumentView[]): string {
  const rows = docs.map(toExportRow);
  const headers: (keyof ExportRow)[] = [
    "id", "file_name", "document_type", "vendor", "document_number", "issue_date", "due_date", "currency",
    "subtotal", "tax", "total", "category", "status", "confidence", "flags", "reviewed_at",
  ];
  const lines = [headers.join(","), ...rows.map((r) => headers.map((h) => csvCell(r[h])).join(","))];
  return `﻿${lines.join("\r\n")}\r\n`;
}

const HEADER_FILL: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0E1116" } };

export async function toXlsx(docs: DocumentView[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "PaperPilot";
  wb.created = new Date();

  const sheet = wb.addWorksheet("Documents", { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = [
    { header: "Vendor", key: "vendor", width: 30 },
    { header: "Type", key: "document_type", width: 16 },
    { header: "Number", key: "document_number", width: 20 },
    { header: "Issue date", key: "issue_date", width: 12 },
    { header: "Due date", key: "due_date", width: 12 },
    { header: "Currency", key: "currency", width: 10 },
    { header: "Subtotal", key: "subtotal", width: 15, style: { numFmt: "#,##0.00" } },
    { header: "Tax", key: "tax", width: 13, style: { numFmt: "#,##0.00" } },
    { header: "Total", key: "total", width: 16, style: { numFmt: "#,##0.00" } },
    { header: "Category", key: "category", width: 22 },
    { header: "Status", key: "status", width: 14 },
    { header: "Confidence", key: "confidence", width: 12, style: { numFmt: "0%" } },
    { header: "Flags", key: "flags", width: 36 },
    { header: "File", key: "file_name", width: 44 },
    { header: "ID", key: "id", width: 28 },
  ];
  docs.forEach((d) => sheet.addRow(toExportRow(d)));
  sheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = HEADER_FILL;
  });
  sheet.autoFilter = { from: "A1", to: { row: 1, column: sheet.columns.length } };

  const items = wb.addWorksheet("Line items", { views: [{ state: "frozen", ySplit: 1 }] });
  items.columns = [
    { header: "Document ID", key: "doc", width: 28 },
    { header: "Vendor", key: "vendor", width: 30 },
    { header: "Date", key: "date", width: 12 },
    { header: "Description", key: "description", width: 48 },
    { header: "Quantity", key: "quantity", width: 10 },
    { header: "Unit price", key: "unitPrice", width: 14, style: { numFmt: "#,##0.00" } },
    { header: "Amount", key: "amount", width: 16, style: { numFmt: "#,##0.00" } },
    { header: "Currency", key: "currency", width: 10 },
  ];
  for (const d of docs) {
    for (const li of d.extraction?.lineItems ?? []) {
      items.addRow({
        doc: d.id,
        vendor: d.summary.vendor,
        date: li.date ?? d.summary.issueDate,
        description: li.description,
        quantity: li.quantity,
        unitPrice: li.unitPrice,
        amount: li.amount,
        currency: d.summary.currency,
      });
    }
  }
  items.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = HEADER_FILL;
  });

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer as ArrayBuffer);
}
