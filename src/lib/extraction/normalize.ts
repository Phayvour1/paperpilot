import { FIELD_LAYOUT } from "../fields";
import type { DocType, ExtractedField, Extraction, LineItem } from "../types";
import type { RawExtraction } from "./schemas";

const clamp01 = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Convert the model's raw structured output into the app's Extraction shape. */
export function normalizeExtraction(
  raw: RawExtraction,
  meta: { docType: DocType; docTypeConfidence: number; model: string; durationMs: number; attempts: number },
): Extraction {
  const fields: ExtractedField[] = FIELD_LAYOUT[meta.docType].map(({ key, label, kind }) => {
    const r = raw.fields[key];
    let value = r?.value ?? null;
    let confidence = clamp01(r?.confidence);

    if (kind === "money" && typeof value === "string") {
      const n = Number(value.replace(/[^0-9.-]/g, ""));
      value = Number.isFinite(n) ? n : null;
    }
    if (kind === "date" && typeof value === "string" && !ISO_DATE.test(value)) {
      confidence = Math.min(confidence, 0.5); // keep it, but make the reviewer look
    }
    if (kind === "currency" && typeof value === "string") value = value.trim().toUpperCase().slice(0, 3);

    return { key, label, kind, value, confidence: value === null ? Math.min(confidence, 0.5) : confidence, source: r?.source_text ?? null };
  });

  const lineItems: LineItem[] = raw.line_items.map((li, i) => ({
    id: `li_${i + 1}`,
    description: li.description,
    date: li.date ?? null,
    quantity: li.quantity ?? null,
    unitPrice: li.unit_price ?? null,
    amount: Number(li.amount) || 0,
    confidence: clamp01(li.confidence),
  }));

  return {
    docType: meta.docType,
    docTypeConfidence: clamp01(meta.docTypeConfidence),
    fields,
    lineItems,
    category: raw.category,
    summary: raw.summary,
    modelNotes: raw.notes,
    mode: "live",
    model: meta.model,
    durationMs: meta.durationMs,
    attempts: meta.attempts,
  };
}
