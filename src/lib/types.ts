/**
 * Core domain types shared by the API, the extraction pipeline and the UI.
 * Everything that crosses the network is plain JSON (no Dates, no classes).
 */

export const DOC_TYPES = ["invoice", "receipt", "bank_statement", "purchase_order"] as const;
export type DocType = (typeof DOC_TYPES)[number];

export const CURRENCIES = ["NGN", "USD", "GBP", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  invoice: "Invoice",
  receipt: "Receipt",
  bank_statement: "Bank statement",
  purchase_order: "Purchase order",
};

export type FieldKey =
  | "vendorName"
  | "vendorAddress"
  | "vendorTaxId"
  | "documentNumber"
  | "issueDate"
  | "dueDate"
  | "billTo"
  | "paymentTerms"
  | "currency"
  | "subtotal"
  | "tax"
  | "total"
  | "accountNumber"
  | "periodStart"
  | "periodEnd"
  | "openingBalance"
  | "closingBalance";

export type FieldKind = "text" | "date" | "money" | "currency";

export interface ExtractedField {
  key: FieldKey;
  label: string;
  kind: FieldKind;
  value: string | number | null;
  /** 0..1 — how sure the model is about this value. */
  confidence: number;
  /** Verbatim text from the document the value was read from, when available. */
  source: string | null;
  /** True once a reviewer has changed the value. */
  edited?: boolean;
}

export interface LineItem {
  id: string;
  description: string;
  /** ISO date — used for bank-statement transactions. */
  date?: string | null;
  quantity: number | null;
  unitPrice: number | null;
  /** Signed amount. Debits on statements are negative. */
  amount: number;
  confidence: number;
}

export interface Extraction {
  docType: DocType;
  docTypeConfidence: number;
  fields: ExtractedField[];
  lineItems: LineItem[];
  category: string;
  summary: string;
  /** Issues the model itself noticed while reading (smudges, handwriting, cut-off pages). */
  modelNotes: string[];
  mode: "demo" | "live";
  model: string;
  durationMs: number;
  attempts: number;
}

export type DocumentStatus =
  | "queued"
  | "processing"
  | "ready"
  | "needs_review"
  | "approved"
  | "rejected"
  | "failed";

export type ProcessingStage = "uploading" | "classifying" | "extracting" | "validating";

export interface DocumentRecord {
  id: string;
  fileName: string;
  fileUrl: string;
  mimeType: string;
  sizeBytes: number;
  pageCount: number | null;
  uploadedAt: string;
  updatedAt: string;
  status: DocumentStatus;
  stage: ProcessingStage | null;
  error: string | null;
  /** Bundled sample this file matched (demo mode), if any. */
  sampleId: string | null;
  extraction: Extraction | null;
  reviewedAt: string | null;
  reviewNote: string | null;
}

/** Derived, never stored: re-computed on every read so edits are reflected instantly. */
export interface DocumentChecks {
  totals: {
    status: "ok" | "mismatch" | "not_applicable";
    expected: number | null;
    actual: number | null;
    difference: number | null;
    message: string;
  };
  duplicate: { status: "ok" | "possible_duplicate"; matches: { id: string; fileName: string; reason: string }[] };
  lowConfidenceFields: FieldKey[];
  overallConfidence: number | null;
}

/** Flat summary used by tables, exports, rules and charts. */
export interface DocumentSummary {
  vendor: string | null;
  documentNumber: string | null;
  issueDate: string | null;
  currency: Currency | null;
  total: number | null;
  docType: DocType | null;
  category: string | null;
}

export interface DocumentView extends DocumentRecord {
  summary: DocumentSummary;
  checks: DocumentChecks | null;
}

/* ---------------------------------------------------------------- Automations */

export type RuleField = "vendor" | "total" | "currency" | "category" | "docType" | "confidence";
export type RuleOperator = "equals" | "contains" | "gt" | "gte" | "lt" | "lte";

export interface RuleCondition {
  field: RuleField;
  operator: RuleOperator;
  value: string | number;
  /** For money comparisons: the currency `value` is expressed in. */
  currency?: Currency;
}

export type RuleActionType = "slack_approval" | "webhook" | "google_sheets" | "auto_approve" | "flag_review";

export interface AutomationRule {
  id: string;
  name: string;
  enabled: boolean;
  trigger: "extracted" | "approved";
  match: "all" | "any";
  conditions: RuleCondition[];
  action: { type: RuleActionType; target?: string };
  runCount: number;
  lastTriggeredAt: string | null;
  createdAt: string;
}

export interface IntegrationSettings {
  webhook: { enabled: boolean; url: string; secret: string; sendOnApprove: boolean };
  slack: { enabled: boolean; webhookUrl: string; channel: string };
  googleSheets: { enabled: boolean; spreadsheetId: string; sheetName: string };
}

export interface ActivityEntry {
  id: string;
  at: string;
  kind: "rule" | "webhook" | "slack" | "sheets" | "export" | "review" | "system";
  status: "success" | "simulated" | "failed" | "skipped";
  title: string;
  detail: string;
  documentId: string | null;
}

export interface AppStatus {
  mode: "demo" | "live";
  model: string;
  limits: { maxFileMb: number; maxPdfPages: number; maxFilesPerUpload: number; rateLimitPerWindow: number; rateWindowMinutes: number };
}
