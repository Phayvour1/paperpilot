/**
 * The single source of truth for every bundled sample document.
 *
 * The same definitions are used to:
 *   1. render the PDFs/PNGs in /public/samples (scripts/generate-samples.ts),
 *   2. produce the precomputed "demo mode" extraction results, and
 *   3. seed the document history shown on first launch.
 *
 * Every company, person, address and number here is fictional.
 */
import type { Currency, DocType, FieldKey } from "../types";

export interface SampleParty {
  name: string;
  lines: string[];
  taxId?: string;
  email?: string;
}

export interface SampleItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface SampleTransaction {
  date: string;
  description: string;
  amount: number;
}

export interface SampleStatement {
  accountNumber: string;
  periodStart: string;
  periodEnd: string;
  openingBalance: number;
  transactions: SampleTransaction[];
}

export interface SampleDocument {
  id: string;
  fileName: string;
  docType: DocType;
  format: "pdf" | "png";
  /** Featured samples are offered in the "Try sample documents" picker. */
  featured: boolean;
  /** One-line description shown in the sample picker. */
  blurb?: string;
  vendor: SampleParty;
  billTo: SampleParty;
  number: string;
  issueDate: string;
  dueDate?: string;
  paymentTerms?: string;
  currency: Currency;
  items: SampleItem[];
  taxRate: number;
  taxLabel: string;
  /** Printed values that intentionally disagree with the line items. */
  printedSubtotal?: number;
  printedTotal?: number;
  category: string;
  design: { accent: string; layout: "classic" | "modern" | "bold" };
  stamp?: string;
  confidence?: Partial<Record<FieldKey, number>>;
  notes?: string[];
  statement?: SampleStatement;
  /** Seeded history only: the review state the record starts in. */
  history?: { status: "approved" | "needs_review" | "rejected"; uploadedAt: string; reviewNote?: string };
}

/* ----------------------------------------------------------------- Parties */

export const BUYER: SampleParty = {
  name: "Brightline Logistics Ltd",
  lines: ["14 Admiralty Way, Lekki Phase 1", "Lagos, Nigeria"],
  email: "accounts@brightline-logistics.example",
};

const V = {
  cloudworks: {
    name: "Cloudworks Lagos Ltd",
    lines: ["Plot 7B Ozumba Mbadiwe Avenue", "Victoria Island, Lagos"],
    taxId: "TIN 10293847-0001",
    email: "billing@cloudworks-lagos.example",
  },
  harbor: {
    name: "Harbor & Pine Print Co.",
    lines: ["418 NW Flanders Street", "Portland, OR 97209, USA"],
    taxId: "EIN 93-4418202",
    email: "hello@harborandpine.example",
  },
  kestrel: {
    name: "Kestrel Analytics Ltd",
    lines: ["3 Tib Street", "Manchester M4 1LA, United Kingdom"],
    taxId: "VAT GB 284 1193 07",
    email: "accounts@kestrel-analytics.example",
  },
  sahel: {
    name: "Sahel Office Supplies Ltd",
    lines: ["22 Aminu Kano Crescent, Wuse II", "Abuja, FCT"],
    taxId: "TIN 20877410-0001",
    email: "sales@saheloffice.example",
  },
  swiftline: {
    name: "Swiftline Couriers",
    lines: ["41 Ikorodu Road, Yaba", "Lagos, Nigeria"],
    taxId: "TIN 31188290-0001",
    email: "billing@swiftline.example",
  },
  figtree: {
    name: "Figtree Design Studio LLC",
    lines: ["901 E 6th Street, Suite 210", "Austin, TX 78702, USA"],
    taxId: "EIN 87-2210934",
    email: "studio@figtree.example",
  },
  northgate: {
    name: "Northgate Legal LLP",
    lines: ["88 Chancery Lane", "London WC2A 1DD, United Kingdom"],
    taxId: "VAT GB 519 3302 44",
    email: "fees@northgate-legal.example",
  },
  voltgrid: {
    name: "Voltgrid Energy Services",
    lines: ["2100 Travis Street", "Houston, TX 77002, USA"],
    taxId: "EIN 74-3390021",
    email: "service@voltgrid.example",
  },
  skyward: {
    name: "Skyward Travel & Tours",
    lines: ["Murtala Muhammed Airport Road", "Ikeja, Lagos"],
    taxId: "TIN 40021987-0001",
    email: "corporate@skyward.example",
  },
  bukka: {
    name: "Bukka Republic Café",
    lines: ["12 Akin Adesola Street", "Victoria Island, Lagos"],
  },
  meridian: {
    name: "Meridian Trust Bank",
    lines: ["Meridian House, 5 Marina", "Lagos Island, Lagos"],
  },
} satisfies Record<string, SampleParty>;

const DESIGN = {
  cloudworks: { accent: "#0F766E", layout: "modern" },
  harbor: { accent: "#9A3412", layout: "classic" },
  kestrel: { accent: "#1D4ED8", layout: "bold" },
  sahel: { accent: "#6D28D9", layout: "modern" },
  swiftline: { accent: "#DC2626", layout: "bold" },
  figtree: { accent: "#BE185D", layout: "modern" },
  northgate: { accent: "#111827", layout: "classic" },
  voltgrid: { accent: "#A16207", layout: "bold" },
  skyward: { accent: "#0369A1", layout: "modern" },
  bukka: { accent: "#111111", layout: "classic" },
  meridian: { accent: "#14532D", layout: "classic" },
} satisfies Record<string, SampleDocument["design"]>;

/* ----------------------------------------------------------- Calculations */

export const round2 = (n: number) => Math.round(n * 100) / 100;

export function sampleTotals(s: SampleDocument) {
  const lineSum = round2(s.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0));
  const subtotal = s.printedSubtotal ?? lineSum;
  const tax = round2(subtotal * s.taxRate);
  const total = s.printedTotal ?? round2(subtotal + tax);
  return { lineSum, subtotal, tax, total };
}

export function statementTotals(st: SampleStatement) {
  const credits = round2(st.transactions.filter((t) => t.amount > 0).reduce((a, t) => a + t.amount, 0));
  const debits = round2(st.transactions.filter((t) => t.amount < 0).reduce((a, t) => a + t.amount, 0));
  const closing = round2(st.openingBalance + credits + debits);
  return { credits, debits, closing };
}

/* -------------------------------------------------------- Featured samples */

const FEATURED: SampleDocument[] = [
  {
    id: "cloudworks-inv-0418",
    fileName: "cloudworks-lagos-invoice-CWL-2026-0418.pdf",
    blurb: "NGN cloud hosting invoice — trips the ₦500k Slack approval rule",
    docType: "invoice",
    format: "pdf",
    featured: true,
    vendor: V.cloudworks,
    billTo: BUYER,
    number: "CWL-2026-0418",
    issueDate: "2026-11-12",
    dueDate: "2026-11-26",
    paymentTerms: "Net 14",
    currency: "NGN",
    items: [
      { description: "Managed Kubernetes cluster (3 nodes) — November", quantity: 1, unitPrice: 950000 },
      { description: "Object storage, 4 TB tier", quantity: 4, unitPrice: 45000 },
      { description: "24/7 SRE support retainer", quantity: 1, unitPrice: 540000 },
    ],
    taxRate: 0.075,
    taxLabel: "VAT (7.5%)",
    category: "Cloud & Software",
    design: DESIGN.cloudworks,
  },
  {
    id: "harbor-pine-inv-5521",
    fileName: "harbor-pine-print-invoice-HP-5521.pdf",
    blurb: "USD print invoice — line items don't add up to the total",
    docType: "invoice",
    format: "pdf",
    featured: true,
    vendor: V.harbor,
    billTo: BUYER,
    number: "HP-5521",
    issueDate: "2026-11-04",
    dueDate: "2026-12-04",
    paymentTerms: "Net 30",
    currency: "USD",
    items: [
      { description: "Trade show banners, 33 × 81 in, retractable", quantity: 4, unitPrice: 185 },
      { description: "Product brochures, A4 tri-fold (2,000 pcs)", quantity: 1, unitPrice: 1150 },
      { description: "Business cards, 350gsm matte (boxes of 500)", quantity: 6, unitPrice: 45 },
      { description: "Design proofs & colour matching", quantity: 2, unitPrice: 90 },
    ],
    taxRate: 0,
    taxLabel: "Sales tax (exempt)",
    printedSubtotal: 2430,
    printedTotal: 2430,
    category: "Marketing",
    design: DESIGN.harbor,
    stamp: "RECEIVED",
    confidence: { dueDate: 0.58, paymentTerms: 0.74 },
    notes: ["A 'RECEIVED' stamp partially covers the due date.", "Printed subtotal differs from the sum of line items."],
  },
  {
    id: "kestrel-inv-1187",
    fileName: "kestrel-analytics-invoice-KA-INV-1187.pdf",
    blurb: "GBP consulting invoice with 20% VAT",
    docType: "invoice",
    format: "pdf",
    featured: true,
    vendor: V.kestrel,
    billTo: BUYER,
    number: "KA-INV-1187",
    issueDate: "2026-11-18",
    dueDate: "2026-12-18",
    paymentTerms: "Net 30",
    currency: "GBP",
    items: [
      { description: "Data pipeline audit (days)", quantity: 3, unitPrice: 850 },
      { description: "Executive KPI dashboard build", quantity: 1, unitPrice: 1900 },
      { description: "Analyst handover workshop", quantity: 1, unitPrice: 450 },
    ],
    taxRate: 0.2,
    taxLabel: "VAT (20%)",
    category: "Professional services",
    design: DESIGN.kestrel,
  },
  {
    id: "kestrel-inv-1187-reminder",
    fileName: "kestrel-analytics-KA-INV-1187-payment-reminder.pdf",
    blurb: "The same Kestrel invoice re-sent as a reminder — a duplicate",
    docType: "invoice",
    format: "pdf",
    featured: true,
    vendor: V.kestrel,
    billTo: BUYER,
    number: "KA-INV-1187",
    issueDate: "2026-11-18",
    dueDate: "2026-12-18",
    paymentTerms: "Net 30",
    currency: "GBP",
    items: [
      { description: "Data pipeline audit (days)", quantity: 3, unitPrice: 850 },
      { description: "Executive KPI dashboard build", quantity: 1, unitPrice: 1900 },
      { description: "Analyst handover workshop", quantity: 1, unitPrice: 450 },
    ],
    taxRate: 0.2,
    taxLabel: "VAT (20%)",
    category: "Professional services",
    design: DESIGN.kestrel,
    stamp: "PAYMENT REMINDER",
    notes: ["Document is marked 'PAYMENT REMINDER'."],
  },
  {
    id: "bukka-receipt-0932",
    fileName: "bukka-republic-receipt-photo.png",
    blurb: "Phone photo of a crumpled café receipt (NGN)",
    docType: "receipt",
    format: "png",
    featured: true,
    vendor: V.bukka,
    billTo: BUYER,
    number: "R-0932",
    issueDate: "2026-11-21",
    paymentTerms: "Card •••• 4417",
    currency: "NGN",
    items: [
      { description: "Jollof rice & grilled chicken", quantity: 4, unitPrice: 6500 },
      { description: "Chapman", quantity: 4, unitPrice: 2500 },
      { description: "Bottled water 75cl", quantity: 6, unitPrice: 500 },
      { description: "Suya platter", quantity: 2, unitPrice: 8000 },
    ],
    taxRate: 0.075,
    taxLabel: "VAT 7.5%",
    category: "Meals & Entertainment",
    design: DESIGN.bukka,
    confidence: { vendorAddress: 0.62, tax: 0.71, documentNumber: 0.77 },
    notes: ["Photo is slightly skewed; the bottom fold obscures part of the VAT line."],
  },
  {
    id: "meridian-statement-nov",
    fileName: "meridian-trust-statement-nov-2026.pdf",
    blurb: "One-page business bank statement with 11 transactions",
    docType: "bank_statement",
    format: "pdf",
    featured: true,
    vendor: V.meridian,
    billTo: BUYER,
    number: "STMT-2026-11-0042",
    issueDate: "2026-11-30",
    currency: "NGN",
    items: [],
    taxRate: 0,
    taxLabel: "",
    category: "Banking",
    design: DESIGN.meridian,
    statement: {
      accountNumber: "0123 4567 89",
      periodStart: "2026-11-01",
      periodEnd: "2026-11-30",
      openingBalance: 12480000,
      transactions: [
        { date: "2026-11-03", description: "Transfer from Coastal Freight Ltd", amount: 4250000 },
        { date: "2026-11-04", description: "POS — Lumen Fuel Station, Lekki", amount: -86400 },
        { date: "2026-11-06", description: "Transfer to Cloudworks Lagos Ltd", amount: -1795250 },
        { date: "2026-11-10", description: "Salary batch — November 2026", amount: -6840000 },
        { date: "2026-11-12", description: "Transfer from Delta Agro Exports", amount: 2900000 },
        { date: "2026-11-14", description: "Transfer to Swiftline Couriers", amount: -312500 },
        { date: "2026-11-18", description: "Account maintenance & stamp duty", amount: -5350 },
        { date: "2026-11-20", description: "Transfer to Sahel Office Supplies Ltd", amount: -1250000 },
        { date: "2026-11-25", description: "Transfer from Coastal Freight Ltd", amount: 3100000 },
        { date: "2026-11-27", description: "Transfer to Skyward Travel & Tours", amount: -684000 },
        { date: "2026-11-28", description: "Interest credit", amount: 18240 },
      ],
    },
  },
  {
    id: "brightline-po-0342",
    fileName: "brightline-purchase-order-PO-2026-0342.pdf",
    blurb: "Purchase order for office furniture (NGN)",
    docType: "purchase_order",
    format: "pdf",
    featured: true,
    vendor: V.sahel,
    billTo: BUYER,
    number: "PO-2026-0342",
    issueDate: "2026-11-09",
    dueDate: "2026-11-30",
    paymentTerms: "50% on order, 50% on delivery",
    currency: "NGN",
    items: [
      { description: "Ergonomic mesh office chair", quantity: 12, unitPrice: 145000 },
      { description: "Electric sit-stand desk, 140 cm", quantity: 6, unitPrice: 285000 },
      { description: "Dual monitor arm, gas spring", quantity: 12, unitPrice: 38500 },
    ],
    taxRate: 0.075,
    taxLabel: "VAT (7.5%)",
    category: "Office & Equipment",
    design: DESIGN.sahel,
  },
  {
    id: "voltgrid-inv-2209",
    fileName: "voltgrid-energy-invoice-VG-2209.pdf",
    blurb: "USD solar maintenance invoice with sales tax",
    docType: "invoice",
    format: "pdf",
    featured: true,
    vendor: V.voltgrid,
    billTo: BUYER,
    number: "VG-2209",
    issueDate: "2026-11-24",
    dueDate: "2026-12-24",
    paymentTerms: "Net 30",
    currency: "USD",
    items: [
      { description: "Quarterly solar array maintenance visit", quantity: 1, unitPrice: 1200 },
      { description: "Battery bank health diagnostics (per unit)", quantity: 8, unitPrice: 75 },
      { description: "Replacement DC fuse kit", quantity: 2, unitPrice: 48 },
    ],
    taxRate: 0.0625,
    taxLabel: "Sales tax (6.25%)",
    category: "Facilities & Utilities",
    design: DESIGN.voltgrid,
  },
];

/* ---------------------------------------------------------- Seeded history */

type HistorySpec = {
  key: keyof typeof V & keyof typeof DESIGN;
  n: string;
  date: string;
  items: [string, number, number][];
  currency: Currency;
  tax: [number, string];
  category: string;
  docType?: DocType;
  status?: "approved" | "needs_review" | "rejected";
  reviewNote?: string;
  confidence?: Partial<Record<FieldKey, number>>;
  terms?: string;
};

function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const NG_VAT: [number, string] = [0.075, "VAT (7.5%)"];
const UK_VAT: [number, string] = [0.2, "VAT (20%)"];
const NO_TAX: [number, string] = [0, "Sales tax (exempt)"];

const HISTORY_SPECS: HistorySpec[] = [
  // Cloud hosting — monthly
  ...(
    [
      ["06", 880000, 3, "0301"],
      ["07", 880000, 3, "0327"],
      ["08", 950000, 4, "0352"],
      ["09", 950000, 4, "0371"],
      ["10", 950000, 4, "0395"],
    ] as const
  ).map(
    ([m, cluster, tb, n]): HistorySpec => ({
      key: "cloudworks",
      n: `CWL-2026-${n}`,
      date: `2026-${m}-12`,
      currency: "NGN",
      tax: NG_VAT,
      category: "Cloud & Software",
      terms: "Net 14",
      items: [
        [`Managed Kubernetes cluster (${tb === 3 ? 2 : 3} nodes)`, 1, cluster],
        ["Object storage, 4 TB tier", tb, 45000],
        ["24/7 SRE support retainer", 1, 540000],
      ],
    }),
  ),
  // Courier — monthly
  ...(
    [
      ["06", 38, "0812"],
      ["07", 44, "0839"],
      ["08", 51, "0877"],
      ["09", 47, "0903"],
      ["10", 62, "0931"],
      ["11", 58, "0958"],
    ] as const
  ).map(
    ([m, deliveries, n]): HistorySpec => ({
      key: "swiftline",
      n: `SWL-${n}`,
      date: `2026-${m}-28`,
      currency: "NGN",
      tax: NG_VAT,
      category: "Logistics",
      terms: "Due on receipt",
      status: m === "11" ? "needs_review" : "approved",
      confidence: m === "11" ? { dueDate: 0.66 } : undefined,
      items: [
        ["Same-day dispatch, Lagos mainland", deliveries, 4500],
        ["Interstate waybill (Lagos → Abuja)", Math.round(deliveries / 6), 18500],
        ["Fuel surcharge", 1, 12000],
      ],
    }),
  ),
  {
    key: "swiftline",
    n: "SWL-0877",
    date: "2026-08-28",
    currency: "NGN",
    tax: NG_VAT,
    category: "Logistics",
    terms: "Due on receipt",
    status: "rejected",
    reviewNote: "Duplicate of SWL-0877 already approved on 2 Sep.",
    items: [
      ["Same-day dispatch, Lagos mainland", 51, 4500],
      ["Interstate waybill (Lagos → Abuja)", 9, 18500],
      ["Fuel surcharge", 1, 12000],
    ],
  },
  {
    key: "kestrel",
    n: "KA-INV-1094",
    date: "2026-07-15",
    currency: "GBP",
    tax: UK_VAT,
    category: "Professional services",
    terms: "Net 30",
    items: [
      ["Analytics discovery sprint (days)", 3, 850],
      ["Data warehouse schema review", 1, 425],
    ],
  },
  {
    key: "kestrel",
    n: "KA-INV-1142",
    date: "2026-09-16",
    currency: "GBP",
    tax: UK_VAT,
    category: "Professional services",
    terms: "Net 30",
    items: [
      ["Forecasting model build (days)", 4, 850],
      ["Model monitoring setup", 1, 650],
    ],
  },
  {
    key: "northgate",
    n: "NGL-26-0219",
    date: "2026-08-21",
    currency: "GBP",
    tax: UK_VAT,
    category: "Professional services",
    terms: "Net 21",
    items: [
      ["Commercial contract review — UK distributor", 1, 2400],
      ["Partner time (hours)", 3, 395],
    ],
  },
  {
    key: "figtree",
    n: "FDS-1041",
    date: "2026-08-07",
    currency: "USD",
    tax: NO_TAX,
    category: "Marketing",
    terms: "Net 15",
    items: [
      ["Brand refresh — logo & identity system", 1, 2800],
      ["Fleet livery mock-ups", 3, 220],
    ],
  },
  {
    key: "figtree",
    n: "FDS-1077",
    date: "2026-10-09",
    currency: "USD",
    tax: NO_TAX,
    category: "Marketing",
    terms: "Net 15",
    items: [
      ["Website landing page design", 1, 1900],
      ["Social media template kit", 1, 650],
    ],
  },
  {
    key: "harbor",
    n: "HP-5398",
    date: "2026-07-22",
    currency: "USD",
    tax: NO_TAX,
    category: "Marketing",
    terms: "Net 30",
    items: [
      ["Vehicle decals, die-cut vinyl", 10, 64],
      ["Product brochures, A4 tri-fold (1,000 pcs)", 1, 640],
    ],
  },
  {
    key: "sahel",
    n: "SOS-7731",
    date: "2026-07-03",
    currency: "NGN",
    tax: NG_VAT,
    category: "Office & Equipment",
    terms: "Net 7",
    items: [
      ["A4 copier paper, 80gsm (cartons)", 20, 21500],
      ["Toner cartridge, HP 58A", 6, 68000],
      ["Whiteboard markers (boxes)", 10, 4200],
    ],
  },
  {
    key: "voltgrid",
    n: "VG-2141",
    date: "2026-08-25",
    currency: "USD",
    tax: [0.0625, "Sales tax (6.25%)"],
    category: "Facilities & Utilities",
    terms: "Net 30",
    items: [
      ["Quarterly solar array maintenance visit", 1, 1200],
      ["Inverter firmware update", 2, 140],
    ],
  },
  {
    key: "skyward",
    n: "SKY-24-6610",
    date: "2026-09-08",
    currency: "NGN",
    tax: NG_VAT,
    category: "Travel",
    terms: "Due on receipt",
    items: [
      ["Return flight LOS–ABV, economy", 4, 168000],
      ["Hotel, Wuse II (room-nights)", 6, 85000],
    ],
  },
  {
    key: "skyward",
    n: "SKY-24-6702",
    date: "2026-11-02",
    currency: "NGN",
    tax: NG_VAT,
    category: "Travel",
    terms: "Due on receipt",
    status: "needs_review",
    confidence: { vendorTaxId: 0.69 },
    items: [
      ["Return flight LOS–PHC, economy", 3, 152000],
      ["Airport transfers", 6, 18000],
    ],
  },
  {
    key: "bukka",
    n: "R-0611",
    date: "2026-07-18",
    currency: "NGN",
    tax: [0.075, "VAT 7.5%"],
    category: "Meals & Entertainment",
    docType: "receipt",
    terms: "Card •••• 4417",
    items: [
      ["Jollof rice & grilled chicken", 6, 6000],
      ["Chapman", 6, 2500],
    ],
  },
  {
    key: "bukka",
    n: "R-0874",
    date: "2026-10-10",
    currency: "NGN",
    tax: [0.075, "VAT 7.5%"],
    category: "Meals & Entertainment",
    docType: "receipt",
    terms: "Cash",
    items: [
      ["Pepper soup (goat)", 3, 5500],
      ["Fried plantain", 3, 1500],
      ["Bottled water 75cl", 3, 500],
    ],
  },
];

function fromSpec(spec: HistorySpec): SampleDocument {
  const docType = spec.docType ?? "invoice";
  const isReceipt = docType === "receipt";
  const status = spec.status ?? "approved";
  return {
    id: `hist-${spec.n.toLowerCase()}${status === "rejected" ? "-resubmitted" : ""}`,
    fileName: `${spec.key}-${spec.n}${status === "rejected" ? "-resubmitted" : ""}.${isReceipt ? "png" : "pdf"}`,
    docType,
    format: isReceipt ? "png" : "pdf",
    featured: false,
    vendor: V[spec.key],
    billTo: BUYER,
    number: spec.n,
    issueDate: spec.date,
    dueDate: isReceipt ? undefined : addDays(spec.date, spec.terms?.startsWith("Net ") ? Number(spec.terms.slice(4)) : 0),
    paymentTerms: spec.terms,
    currency: spec.currency,
    items: spec.items.map(([description, quantity, unitPrice]) => ({ description, quantity, unitPrice })),
    taxRate: spec.tax[0],
    taxLabel: spec.tax[1],
    category: spec.category,
    design: DESIGN[spec.key],
    confidence: spec.confidence,
    history: {
      status,
      uploadedAt: `${addDays(spec.date, status === "rejected" ? 6 : 2)}T09:${String(10 + (spec.n.length * 7) % 49).padStart(2, "0")}:00.000Z`,
      reviewNote: spec.reviewNote,
    },
  };
}

export const FEATURED_SAMPLES = FEATURED;
export const HISTORY_SAMPLES = HISTORY_SPECS.map(fromSpec);
export const ALL_SAMPLES: SampleDocument[] = [...FEATURED, ...HISTORY_SAMPLES];

export function sampleFileUrl(s: SampleDocument) {
  return `/samples/${s.fileName}`;
}

export function findSample(id: string) {
  return ALL_SAMPLES.find((s) => s.id === id) ?? null;
}
