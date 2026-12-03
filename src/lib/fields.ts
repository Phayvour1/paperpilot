import type { DocType, ExtractedField, FieldKey, FieldKind } from "./types";

interface FieldDef {
  key: FieldKey;
  label: string;
  kind: FieldKind;
}

const f = (key: FieldKey, label: string, kind: FieldKind = "text"): FieldDef => ({ key, label, kind });

/** Which fields each document type exposes, in display order. */
export const FIELD_LAYOUT: Record<DocType, FieldDef[]> = {
  invoice: [
    f("vendorName", "Vendor"),
    f("vendorAddress", "Vendor address"),
    f("vendorTaxId", "Vendor tax ID"),
    f("documentNumber", "Invoice number"),
    f("issueDate", "Issue date", "date"),
    f("dueDate", "Due date", "date"),
    f("billTo", "Bill to"),
    f("paymentTerms", "Payment terms"),
    f("currency", "Currency", "currency"),
    f("subtotal", "Subtotal", "money"),
    f("tax", "Tax", "money"),
    f("total", "Total", "money"),
  ],
  receipt: [
    f("vendorName", "Merchant"),
    f("vendorAddress", "Merchant address"),
    f("documentNumber", "Receipt number"),
    f("issueDate", "Date", "date"),
    f("paymentTerms", "Payment method"),
    f("currency", "Currency", "currency"),
    f("subtotal", "Subtotal", "money"),
    f("tax", "Tax", "money"),
    f("total", "Total", "money"),
  ],
  purchase_order: [
    f("vendorName", "Supplier"),
    f("vendorAddress", "Supplier address"),
    f("documentNumber", "PO number"),
    f("issueDate", "Order date", "date"),
    f("dueDate", "Delivery by", "date"),
    f("billTo", "Buyer"),
    f("paymentTerms", "Payment terms"),
    f("currency", "Currency", "currency"),
    f("subtotal", "Subtotal", "money"),
    f("tax", "Tax", "money"),
    f("total", "Total", "money"),
  ],
  bank_statement: [
    f("vendorName", "Bank"),
    f("billTo", "Account holder"),
    f("accountNumber", "Account number"),
    f("documentNumber", "Statement number"),
    f("periodStart", "Period start", "date"),
    f("periodEnd", "Period end", "date"),
    f("currency", "Currency", "currency"),
    f("openingBalance", "Opening balance", "money"),
    f("closingBalance", "Closing balance", "money"),
  ],
};

export const LOW_CONFIDENCE_THRESHOLD = 0.8;

export function getField(fields: ExtractedField[], key: FieldKey) {
  return fields.find((x) => x.key === key) ?? null;
}

export function fieldValue(fields: ExtractedField[], key: FieldKey) {
  return getField(fields, key)?.value ?? null;
}

export function numericField(fields: ExtractedField[], key: FieldKey): number | null {
  const v = fieldValue(fields, key);
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v.replace(/[^0-9.-]/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function stringField(fields: ExtractedField[], key: FieldKey): string | null {
  const v = fieldValue(fields, key);
  if (v === null || v === undefined) return null;
  return String(v);
}
