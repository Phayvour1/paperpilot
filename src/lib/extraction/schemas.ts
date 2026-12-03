/**
 * Zod schemas sent to Claude as structured-output formats.
 * One classification schema, then one extraction schema per document type.
 * Keys under `fields` are the app's FieldKey names so normalisation stays trivial.
 */
import { z } from "zod";
import { DOC_TYPES, type DocType } from "../types";

export const SPEND_CATEGORIES = [
  "Cloud & Software",
  "Professional services",
  "Marketing",
  "Logistics",
  "Office & Equipment",
  "Travel",
  "Meals & Entertainment",
  "Facilities & Utilities",
  "Banking",
  "Other",
] as const;

export const ClassificationSchema = z.object({
  doc_type: z.enum(DOC_TYPES).describe("The kind of business document this is."),
  confidence: z.number().describe("0 to 1 — how certain you are about doc_type."),
  is_business_document: z.boolean().describe("False if this is not a financial/business document at all."),
  reason: z.string().describe("One short sentence explaining the classification."),
});
export type Classification = z.infer<typeof ClassificationSchema>;

const conf = z.number().describe("0 to 1. Lower it for blurry, handwritten, partially hidden or inferred values.");
const src = z
  .string()
  .nullable()
  .describe("The exact text as printed on the document that the value was read from (verbatim, max ~80 chars), or null.");

const text = (description: string) =>
  z.object({ value: z.string().nullable().describe(description), confidence: conf, source_text: src });
const date = (description: string) =>
  z.object({ value: z.string().nullable().describe(`${description} ISO 8601 (YYYY-MM-DD).`), confidence: conf, source_text: src });
const money = (description: string) =>
  z.object({
    value: z.number().nullable().describe(`${description} Plain number, no symbols or thousands separators.`),
    confidence: conf,
    source_text: src,
  });
const currency = text("ISO 4217 currency code, e.g. NGN, USD, GBP, EUR. Infer from symbols like ₦, $, £, €.");

const lineItem = z.object({
  description: z.string(),
  quantity: z.number().nullable(),
  unit_price: z.number().nullable(),
  amount: z.number().describe("Line total as printed."),
  confidence: conf,
});

const transaction = z.object({
  date: z.string().nullable().describe("ISO 8601 (YYYY-MM-DD)."),
  description: z.string(),
  amount: z.number().describe("Signed: credits/deposits positive, debits/withdrawals negative."),
  confidence: conf,
});

const common = {
  category: z.enum(SPEND_CATEGORIES).describe("Best-fit spend category for bookkeeping."),
  summary: z.string().describe("One sentence describing the document for a reviewer."),
  notes: z
    .array(z.string())
    .describe("Problems you noticed while reading: smudges, stamps over text, handwriting, cut-off content, arithmetic that does not add up. Empty if none."),
};

export const InvoiceSchema = z.object({
  fields: z.object({
    vendorName: text("Legal name of the company issuing the invoice."),
    vendorAddress: text("Vendor postal address on one line."),
    vendorTaxId: text("Vendor VAT/TIN/EIN number."),
    documentNumber: text("Invoice number."),
    issueDate: date("Invoice date."),
    dueDate: date("Payment due date."),
    billTo: text("Name of the customer being billed."),
    paymentTerms: text("Payment terms, e.g. 'Net 30'."),
    currency,
    subtotal: money("Subtotal before tax, as printed."),
    tax: money("Total tax amount, as printed."),
    total: money("Grand total / amount due, as printed."),
  }),
  line_items: z.array(lineItem),
  ...common,
});

export const ReceiptSchema = z.object({
  fields: z.object({
    vendorName: text("Merchant name."),
    vendorAddress: text("Merchant address on one line."),
    documentNumber: text("Receipt / transaction number."),
    issueDate: date("Purchase date."),
    paymentTerms: text("Payment method, e.g. 'Cash' or 'Card •••• 1234'."),
    currency,
    subtotal: money("Subtotal before tax, as printed."),
    tax: money("Tax amount, as printed."),
    total: money("Total paid, as printed."),
  }),
  line_items: z.array(lineItem),
  ...common,
});

export const PurchaseOrderSchema = z.object({
  fields: z.object({
    vendorName: text("Supplier the order is placed with."),
    vendorAddress: text("Supplier address on one line."),
    documentNumber: text("Purchase order number."),
    issueDate: date("Order date."),
    dueDate: date("Requested delivery date."),
    billTo: text("Buyer company name."),
    paymentTerms: text("Payment terms."),
    currency,
    subtotal: money("Subtotal before tax, as printed."),
    tax: money("Tax amount, as printed."),
    total: money("Order total, as printed."),
  }),
  line_items: z.array(lineItem),
  ...common,
});

export const BankStatementSchema = z.object({
  fields: z.object({
    vendorName: text("Bank name."),
    billTo: text("Account holder name."),
    accountNumber: text("Account number as printed (may be masked)."),
    documentNumber: text("Statement number or reference."),
    periodStart: date("First day of the statement period."),
    periodEnd: date("Last day of the statement period."),
    currency,
    openingBalance: money("Opening balance, as printed."),
    closingBalance: money("Closing balance, as printed."),
  }),
  line_items: z.array(transaction).describe("Every transaction row, in order."),
  ...common,
});

export const EXTRACTION_SCHEMAS = {
  invoice: InvoiceSchema,
  receipt: ReceiptSchema,
  purchase_order: PurchaseOrderSchema,
  bank_statement: BankStatementSchema,
} satisfies Record<DocType, z.ZodType>;

export type RawField = { value: string | number | null; confidence: number; source_text: string | null };
export type RawLineItem = {
  description: string;
  quantity?: number | null;
  unit_price?: number | null;
  amount: number;
  date?: string | null;
  confidence: number;
};
export interface RawExtraction {
  fields: Record<string, RawField>;
  line_items: RawLineItem[];
  category: string;
  summary: string;
  notes: string[];
}
