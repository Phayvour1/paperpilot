/**
 * Demo-mode extraction: precomputed results for the bundled sample documents.
 * Used when ANTHROPIC_API_KEY is not configured so the portfolio demo never breaks.
 *
 * The values and "source" snippets are derived from the same catalog that renders the
 * sample files, so the highlight-on-hover in the review screen lines up with the PDF text.
 */
import { FIELD_LAYOUT } from "../fields";
import { formatDate, formatMoney } from "../format";
import { round2, sampleTotals, statementTotals, type SampleDocument } from "../samples/catalog";
import type { ExtractedField, Extraction, FieldKey, LineItem } from "../types";

export const DEMO_MODEL_LABEL = "demo (precomputed)";

/** Deterministic pseudo-confidence in [0.92, 0.995] so results look natural but stable. */
function stableConfidence(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const unit = ((h >>> 0) % 1000) / 1000;
  return round2(0.92 + unit * 0.075);
}

function valueAndSource(s: SampleDocument, key: FieldKey): [string | number | null, string | null] {
  const t = sampleTotals(s);
  switch (key) {
    case "vendorName":
      return [s.vendor.name, s.vendor.name];
    case "vendorAddress":
      return [s.vendor.lines.join(", "), s.vendor.lines[0]];
    case "vendorTaxId":
      return [s.vendor.taxId ?? null, s.vendor.taxId ?? null];
    case "documentNumber":
      return [s.number, s.number];
    case "issueDate":
      return [s.issueDate, formatDate(s.issueDate)];
    case "dueDate":
      return [s.dueDate ?? null, s.dueDate ? formatDate(s.dueDate) : null];
    case "billTo":
      return [s.billTo.name, s.billTo.name];
    case "paymentTerms":
      return [s.paymentTerms ?? null, s.paymentTerms ?? null];
    case "currency":
      return [s.currency, s.currency];
    case "subtotal":
      return [t.subtotal, formatMoney(t.subtotal, s.currency)];
    case "tax":
      return [t.tax, formatMoney(t.tax, s.currency)];
    case "total":
      return [t.total, formatMoney(t.total, s.currency)];
    case "accountNumber":
      return [s.statement?.accountNumber ?? null, s.statement?.accountNumber ?? null];
    case "periodStart":
      return [s.statement?.periodStart ?? null, s.statement ? formatDate(s.statement.periodStart) : null];
    case "periodEnd":
      return [s.statement?.periodEnd ?? null, s.statement ? formatDate(s.statement.periodEnd) : null];
    case "openingBalance":
      return [s.statement?.openingBalance ?? null, s.statement ? formatMoney(s.statement.openingBalance, s.currency) : null];
    case "closingBalance": {
      if (!s.statement) return [null, null];
      const closing = statementTotals(s.statement).closing;
      return [closing, formatMoney(closing, s.currency)];
    }
  }
}

export function buildDemoExtraction(s: SampleDocument): Omit<Extraction, "durationMs" | "attempts"> {
  const fields: ExtractedField[] = FIELD_LAYOUT[s.docType].map(({ key, label, kind }) => {
    const [value, source] = valueAndSource(s, key);
    const confidence = s.confidence?.[key] ?? (value === null ? 0.4 : stableConfidence(`${s.id}:${key}`));
    return { key, label, kind, value, source, confidence };
  });

  const lineItems: LineItem[] = s.statement
    ? s.statement.transactions.map((tx, i) => ({
        id: `li_${i + 1}`,
        date: tx.date,
        description: tx.description,
        quantity: null,
        unitPrice: null,
        amount: tx.amount,
        confidence: stableConfidence(`${s.id}:tx:${i}`),
      }))
    : s.items.map((item, i) => ({
        id: `li_${i + 1}`,
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        amount: round2(item.quantity * item.unitPrice),
        confidence: s.docType === "receipt" ? round2(stableConfidence(`${s.id}:li:${i}`) - 0.06) : stableConfidence(`${s.id}:li:${i}`),
      }));

  const t = sampleTotals(s);
  const summary =
    s.docType === "bank_statement"
      ? `${s.vendor.name} statement for ${s.billTo.name}, ${formatDate(s.statement?.periodStart)} – ${formatDate(s.statement?.periodEnd)}, ${s.statement?.transactions.length ?? 0} transactions.`
      : `${s.vendor.name} ${s.docType.replace("_", " ")} ${s.number} for ${formatMoney(t.total, s.currency)} (${s.items.length} line items).`;

  return {
    docType: s.docType,
    docTypeConfidence: 0.99,
    fields,
    lineItems,
    category: s.category,
    summary,
    modelNotes: s.notes ?? [],
    mode: "demo",
    model: DEMO_MODEL_LABEL,
  };
}
