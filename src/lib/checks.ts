/**
 * Validation checks that run on every read of a document:
 *  - totals reconciliation (line items vs printed subtotal/total, or balance roll-forward)
 *  - duplicate detection across the whole document set
 *  - low-confidence fields
 */
import { LOW_CONFIDENCE_THRESHOLD, numericField, stringField } from "./fields";
import { formatMoney } from "./format";
import type { Currency, DocumentChecks, DocumentRecord, DocumentSummary, DocumentView, Extraction } from "./types";

const round2 = (n: number) => Math.round(n * 100) / 100;

export function summarize(doc: DocumentRecord): DocumentSummary {
  const x = doc.extraction;
  if (!x) {
    return { vendor: null, documentNumber: null, issueDate: null, currency: null, total: null, docType: null, category: null };
  }
  const isStatement = x.docType === "bank_statement";
  return {
    vendor: stringField(x.fields, "vendorName"),
    documentNumber: stringField(x.fields, "documentNumber"),
    issueDate: stringField(x.fields, isStatement ? "periodEnd" : "issueDate"),
    currency: (stringField(x.fields, "currency") as Currency | null) ?? null,
    total: numericField(x.fields, isStatement ? "closingBalance" : "total"),
    docType: x.docType,
    category: x.category,
  };
}

/** Allow for rounding on per-line tax and currency formatting. */
function tolerance(amount: number) {
  return Math.max(0.05, Math.abs(amount) * 0.0005);
}

export function checkTotals(x: Extraction): DocumentChecks["totals"] {
  const currency = stringField(x.fields, "currency") as Currency | null;
  const lineSum = round2(x.lineItems.reduce((sum, li) => sum + (Number.isFinite(li.amount) ? li.amount : 0), 0));

  if (x.docType === "bank_statement") {
    const opening = numericField(x.fields, "openingBalance");
    const closing = numericField(x.fields, "closingBalance");
    if (opening === null || closing === null) {
      return { status: "not_applicable", expected: null, actual: null, difference: null, message: "Opening or closing balance missing." };
    }
    const expected = round2(opening + lineSum);
    const difference = round2(closing - expected);
    const ok = Math.abs(difference) <= tolerance(closing);
    return {
      status: ok ? "ok" : "mismatch",
      expected,
      actual: closing,
      difference,
      message: ok
        ? `Opening balance + ${x.lineItems.length} transactions reconciles to the closing balance.`
        : `Opening balance + transactions = ${formatMoney(expected, currency)}, but the statement shows ${formatMoney(closing, currency)} (off by ${formatMoney(Math.abs(difference), currency)}).`,
    };
  }

  if (x.lineItems.length === 0) {
    return { status: "not_applicable", expected: null, actual: null, difference: null, message: "No line items to reconcile." };
  }

  const subtotal = numericField(x.fields, "subtotal");
  const tax = numericField(x.fields, "tax") ?? 0;
  const total = numericField(x.fields, "total");

  // Compare line items to the subtotal when there is one, otherwise to (total - tax).
  const printed = subtotal ?? (total !== null ? round2(total - tax) : null);
  if (printed === null) {
    return { status: "not_applicable", expected: lineSum, actual: null, difference: null, message: "No subtotal or total found to reconcile against." };
  }
  const lineDiff = round2(printed - lineSum);
  if (Math.abs(lineDiff) > tolerance(printed)) {
    return {
      status: "mismatch",
      expected: lineSum,
      actual: printed,
      difference: lineDiff,
      message: `Line items sum to ${formatMoney(lineSum, currency)} but the document says ${formatMoney(printed, currency)} (off by ${formatMoney(Math.abs(lineDiff), currency)}).`,
    };
  }
  if (subtotal !== null && total !== null) {
    const totalDiff = round2(total - (subtotal + tax));
    if (Math.abs(totalDiff) > tolerance(total)) {
      return {
        status: "mismatch",
        expected: round2(subtotal + tax),
        actual: total,
        difference: totalDiff,
        message: `Subtotal + tax = ${formatMoney(subtotal + tax, currency)} but the total reads ${formatMoney(total, currency)}.`,
      };
    }
  }
  return {
    status: "ok",
    expected: lineSum,
    actual: printed,
    difference: 0,
    message: `${x.lineItems.length} line items reconcile with the ${subtotal !== null ? "subtotal" : "total"}.`,
  };
}

const normalize = (s: string | null) => (s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

export function findDuplicates(doc: DocumentRecord, all: DocumentRecord[]): DocumentChecks["duplicate"] {
  const me = summarize(doc);
  if (!doc.extraction || doc.status === "rejected" || !me.vendor) return { status: "ok", matches: [] };
  const matches: DocumentChecks["duplicate"]["matches"] = [];

  for (const other of all) {
    if (other.id === doc.id || other.status === "rejected" || !other.extraction) continue;
    const them = summarize(other);
    if (normalize(them.vendor) !== normalize(me.vendor)) continue;
    if (me.documentNumber && normalize(them.documentNumber) === normalize(me.documentNumber)) {
      matches.push({ id: other.id, fileName: other.fileName, reason: `Same vendor and document number (${me.documentNumber})` });
    } else if (me.total !== null && them.total === me.total && them.issueDate === me.issueDate && them.currency === me.currency) {
      matches.push({ id: other.id, fileName: other.fileName, reason: "Same vendor, date and total" });
    }
  }
  return { status: matches.length ? "possible_duplicate" : "ok", matches };
}

export function computeChecks(doc: DocumentRecord, all: DocumentRecord[]): DocumentChecks | null {
  const x = doc.extraction;
  if (!x) return null;
  const lowConfidenceFields = x.fields
    .filter((f) => f.value !== null && !f.edited && f.confidence < LOW_CONFIDENCE_THRESHOLD)
    .map((f) => f.key);
  const scored = x.fields.filter((f) => f.value !== null);
  const overallConfidence = scored.length ? round2(scored.reduce((a, f) => a + (f.edited ? 1 : f.confidence), 0) / scored.length) : null;
  return {
    totals: checkTotals(x),
    duplicate: findDuplicates(doc, all),
    lowConfidenceFields,
    overallConfidence,
  };
}

export function toView(doc: DocumentRecord, all: DocumentRecord[]): DocumentView {
  return { ...doc, summary: summarize(doc), checks: computeChecks(doc, all) };
}

export function needsReview(checks: DocumentChecks | null) {
  if (!checks) return true;
  return checks.totals.status === "mismatch" || checks.duplicate.status === "possible_duplicate" || checks.lowConfidenceFields.length > 0;
}

export function flagLabels(checks: DocumentChecks | null): string[] {
  if (!checks) return [];
  const flags: string[] = [];
  if (checks.totals.status === "mismatch") flags.push("Totals mismatch");
  if (checks.duplicate.status === "possible_duplicate") flags.push("Possible duplicate");
  if (checks.lowConfidenceFields.length) flags.push(`${checks.lowConfidenceFields.length} low-confidence field${checks.lowConfidenceFields.length > 1 ? "s" : ""}`);
  return flags;
}
