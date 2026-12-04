/**
 * Pure rule evaluation — shared by the server (to run automations) and the
 * browser (to preview which documents a rule would match before saving it).
 */
import { formatMoney, formatPercent } from "./format";
import { convert } from "./fx";
import type { AutomationRule, Currency, DocumentView, RuleActionType, RuleCondition, RuleField, RuleOperator } from "./types";
import { DOC_TYPE_LABELS } from "./types";

export const RULE_FIELD_LABELS: Record<RuleField, string> = {
  vendor: "Vendor",
  total: "Total",
  currency: "Currency",
  category: "Category",
  docType: "Document type",
  confidence: "Confidence",
};

export const OPERATOR_LABELS: Record<RuleOperator, string> = {
  equals: "is",
  contains: "contains",
  gt: ">",
  gte: "≥",
  lt: "<",
  lte: "≤",
};

export const ACTION_LABELS: Record<RuleActionType, string> = {
  slack_approval: "Send to Slack for approval",
  webhook: "POST to webhook (Zapier / n8n / Make)",
  google_sheets: "Append row to Google Sheets (preview)",
  auto_approve: "Auto-approve",
  flag_review: "Flag for manual review",
};

export const NUMERIC_FIELDS: RuleField[] = ["total", "confidence"];

export function operatorsFor(field: RuleField): RuleOperator[] {
  return NUMERIC_FIELDS.includes(field) ? ["gt", "gte", "lt", "lte", "equals"] : ["equals", "contains"];
}

function compareNumber(actual: number, op: RuleOperator, expected: number) {
  switch (op) {
    case "gt":
      return actual > expected;
    case "gte":
      return actual >= expected;
    case "lt":
      return actual < expected;
    case "lte":
      return actual <= expected;
    case "equals":
      return Math.abs(actual - expected) < 0.005;
    default:
      return false;
  }
}

function compareText(actual: string, op: RuleOperator, expected: string) {
  const a = actual.toLowerCase().trim();
  const e = expected.toLowerCase().trim();
  return op === "contains" ? a.includes(e) : a === e;
}

export function conditionMatches(c: RuleCondition, doc: DocumentView): boolean {
  const s = doc.summary;
  switch (c.field) {
    case "vendor":
      return s.vendor !== null && compareText(s.vendor, c.operator, String(c.value));
    case "currency":
      return s.currency !== null && compareText(s.currency, c.operator, String(c.value));
    case "category":
      return s.category !== null && compareText(s.category, c.operator, String(c.value));
    case "docType":
      return s.docType !== null && (compareText(s.docType, c.operator, String(c.value)) || compareText(DOC_TYPE_LABELS[s.docType], c.operator, String(c.value)));
    case "confidence": {
      const conf = doc.checks?.overallConfidence;
      return conf !== null && conf !== undefined && compareNumber(conf, c.operator, Number(c.value));
    }
    case "total": {
      if (s.total === null || !s.currency) return false;
      const target = (c.currency ?? s.currency) as Currency;
      const amount = convert(s.total, s.currency, target);
      return compareNumber(amount, c.operator, Number(c.value));
    }
  }
}

export function ruleMatches(rule: AutomationRule, doc: DocumentView): boolean {
  if (!doc.extraction) return false;
  if (rule.conditions.length === 0) return true;
  return rule.match === "all" ? rule.conditions.every((c) => conditionMatches(c, doc)) : rule.conditions.some((c) => conditionMatches(c, doc));
}

export function describeCondition(c: RuleCondition): string {
  let value: string;
  if (c.field === "total") value = formatMoney(Number(c.value), c.currency ?? null).replace(/\.00$/, "");
  else if (c.field === "confidence") value = formatPercent(Number(c.value));
  else if (c.field === "docType") value = DOC_TYPE_LABELS[c.value as keyof typeof DOC_TYPE_LABELS] ?? String(c.value);
  else value = `“${c.value}”`;
  return `${RULE_FIELD_LABELS[c.field]} ${OPERATOR_LABELS[c.operator]} ${value}`;
}
