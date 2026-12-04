import { buildDemoExtraction, DEMO_MODEL_LABEL } from "../extraction/demo";
import type { DatabaseShape } from "../repository/types";
import type { ActivityEntry, AutomationRule, DocumentRecord } from "../types";
import { HISTORY_SAMPLES, sampleFileUrl } from "./catalog";

export const DB_VERSION = 3;

function seededDocuments(): DocumentRecord[] {
  return HISTORY_SAMPLES.map((s) => {
    const uploadedAt = s.history?.uploadedAt ?? `${s.issueDate}T09:00:00.000Z`;
    const status = s.history?.status ?? "approved";
    const reviewed = status === "approved" || status === "rejected";
    return {
      id: `doc_${s.id}`,
      fileName: s.fileName,
      fileUrl: sampleFileUrl(s),
      mimeType: s.format === "pdf" ? "application/pdf" : "image/png",
      sizeBytes: s.format === "pdf" ? 38_000 + s.items.length * 1_200 : 412_000,
      pageCount: 1,
      uploadedAt,
      updatedAt: uploadedAt,
      status,
      stage: null,
      error: null,
      sampleId: s.id,
      extraction: { ...buildDemoExtraction(s), model: DEMO_MODEL_LABEL, durationMs: 4200 + s.items.length * 310, attempts: 1 },
      reviewedAt: reviewed ? new Date(new Date(uploadedAt).getTime() + 3 * 3600_000).toISOString() : null,
      reviewNote: s.history?.reviewNote ?? null,
    };
  });
}

function seededRules(): AutomationRule[] {
  const createdAt = "2026-06-02T10:00:00.000Z";
  return [
    {
      id: "rule_large_cloud",
      name: "Large Cloudworks invoices need sign-off",
      enabled: true,
      trigger: "extracted",
      match: "all",
      conditions: [
        { field: "vendor", operator: "contains", value: "Cloudworks" },
        { field: "total", operator: "gt", value: 500000, currency: "NGN" },
      ],
      action: { type: "slack_approval", target: "#finance-approvals" },
      runCount: 5,
      lastTriggeredAt: "2026-10-14T09:40:00.000Z",
      createdAt,
    },
    {
      id: "rule_auto_receipts",
      name: "Auto-approve small, clean receipts",
      enabled: true,
      trigger: "extracted",
      match: "all",
      conditions: [
        { field: "docType", operator: "equals", value: "receipt" },
        { field: "total", operator: "lt", value: 75000, currency: "NGN" },
        { field: "confidence", operator: "gte", value: 0.9 },
      ],
      action: { type: "auto_approve" },
      runCount: 2,
      lastTriggeredAt: "2026-10-12T11:05:00.000Z",
      createdAt,
    },
    {
      id: "rule_gbp_review",
      name: "Flag foreign-currency invoices over £2,000",
      enabled: true,
      trigger: "extracted",
      match: "all",
      conditions: [
        { field: "currency", operator: "equals", value: "GBP" },
        { field: "total", operator: "gt", value: 2000, currency: "GBP" },
      ],
      action: { type: "flag_review" },
      runCount: 3,
      lastTriggeredAt: "2026-09-18T08:12:00.000Z",
      createdAt,
    },
    {
      id: "rule_sheets_ledger",
      name: "Append approved invoices to the AP ledger",
      enabled: true,
      trigger: "approved",
      match: "all",
      conditions: [{ field: "docType", operator: "equals", value: "invoice" }],
      action: { type: "google_sheets", target: "AP Ledger 2026" },
      runCount: 17,
      lastTriggeredAt: "2026-11-03T15:20:00.000Z",
      createdAt,
    },
    {
      id: "rule_webhook_n8n",
      name: "Send every approval to n8n",
      enabled: false,
      trigger: "approved",
      match: "any",
      conditions: [],
      action: { type: "webhook" },
      runCount: 0,
      lastTriggeredAt: null,
      createdAt,
    },
  ];
}

function seededActivity(): ActivityEntry[] {
  return [
    {
      id: "act_seed_1",
      at: "2026-11-03T15:20:00.000Z",
      kind: "sheets",
      status: "simulated",
      title: "Appended 1 row to “AP Ledger 2026”",
      detail: "Rule “Append approved invoices to the AP ledger”. Google Sheets delivery is in preview, so the row was recorded here instead.",
      documentId: null,
    },
    {
      id: "act_seed_2",
      at: "2026-10-14T09:40:00.000Z",
      kind: "slack",
      status: "simulated",
      title: "Approval request posted to #finance-approvals",
      detail: "Cloudworks Lagos Ltd · CWL-2026-0395 · ₦1,795,250.00",
      documentId: "doc_hist-cwl-2026-0395",
    },
  ];
}

const DEFAULT_INTEGRATIONS = () => ({
  webhook: { enabled: false, url: "", secret: "", sendOnApprove: true },
  slack: { enabled: false, webhookUrl: "", channel: "#finance-approvals" },
  googleSheets: { enabled: false, spreadsheetId: "", sheetName: "AP Ledger 2026" },
});

/** A new company's workspace: nothing uploaded yet, no rules switched on. */
export function buildEmptyWorkspace(): DatabaseShape {
  return { version: DB_VERSION, documents: [], rules: [], integrations: DEFAULT_INTEGRATIONS(), activity: [] };
}

export function buildSeed(): DatabaseShape {
  return {
    version: DB_VERSION,
    documents: seededDocuments(),
    rules: seededRules(),
    integrations: DEFAULT_INTEGRATIONS(),
    activity: seededActivity(),
  };
}
