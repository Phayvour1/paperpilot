import type { Metadata } from "next";
import { CodeBlock } from "@/components/site/code-block";
import { PageIntro } from "@/components/site/page-intro";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = { title: "Docs" };

const SECTIONS = [
  { id: "documents", label: "Supported documents" },
  { id: "checks", label: "Checks" },
  { id: "rules", label: "Rules" },
  { id: "exports", label: "Export formats" },
  { id: "webhooks", label: "Webhooks" },
  { id: "limits", label: "Limits" },
];

const PAYLOAD = `POST /your/endpoint
content-type: application/json
x-paperpilot-event: document.approved
x-paperpilot-signature: sha256=5b0e9f…

{
  "event": "document.approved",
  "rule": "Send every approval to n8n",
  "document": {
    "id": "doc_hist-cwl-2026-0395",
    "file_name": "cloudworks-lagos-invoice-CWL-2026-0395.pdf",
    "document_type": "Invoice",
    "vendor": "Cloudworks Lagos Ltd",
    "document_number": "CWL-2026-0395",
    "issue_date": "2026-10-12",
    "due_date": "2026-10-26",
    "currency": "NGN",
    "subtotal": 1670000,
    "tax": 125250,
    "total": 1795250,
    "category": "Cloud & Software",
    "status": "approved",
    "confidence": 0.95,
    "flags": "",
    "reviewed_at": "2026-10-12T12:00:00.000Z",
    "line_items": [
      { "description": "24/7 SRE support retainer", "date": null,
        "quantity": 1, "unit_price": 540000, "amount": 540000 }
    ]
  }
}`;

const VERIFY = `import { createHmac, timingSafeEqual } from "node:crypto";

// Use the raw request body, before any JSON parsing.
export function verify(rawBody: string, signature: string, secret: string) {
  const expected = "sha256=" + createHmac("sha256", secret).update(rawBody).digest("hex");
  if (signature.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}`;

const COLUMNS: Array<[string, string]> = [
  ["id", "PaperPilot document id"],
  ["file_name", "Original file name"],
  ["document_type", "Invoice, Receipt, Bank statement or Purchase order"],
  ["vendor", "Vendor, or the bank for statements"],
  ["document_number", "Invoice, receipt, PO or statement number"],
  ["issue_date / due_date", "ISO dates (YYYY-MM-DD). Statements use the period end"],
  ["currency", "NGN, USD, GBP or EUR"],
  ["subtotal / tax / total", "Numbers, in the document's own currency. Statements report the closing balance as total"],
  ["category", "Spend category, editable during review"],
  ["status", "needs_review, ready, approved or rejected"],
  ["confidence", "Average field confidence, 0 to 1"],
  ["flags", "Semicolon-separated, e.g. Totals mismatch; Possible duplicate"],
  ["reviewed_at", "When the document was approved or rejected"],
];

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="scroll-mt-20 text-[22px] font-semibold tracking-[-0.025em]">
      {children}
    </h2>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-[15px] leading-relaxed text-muted">{children}</p>;
}

function Code({ children }: { children: React.ReactNode }) {
  return <code className="rounded-sm bg-surface-2 px-1 font-mono text-[13px] text-foreground">{children}</code>;
}

export default function DocsPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <PageIntro eyebrow="Docs" title="How PaperPilot reads, checks and delivers your documents">
          The reference for finance teams setting up rules and for developers receiving webhooks.
        </PageIntro>
        <div className="mx-auto grid max-w-[1200px] gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[200px_minmax(0,1fr)]">
          <nav className="hidden lg:block" aria-label="On this page">
            <ul className="sticky top-20 space-y-2 text-[13.5px] text-muted">
              {SECTIONS.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="hover:text-foreground">
                    {section.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <article className="max-w-[760px] space-y-16">
            <section>
              <H2 id="documents">Supported documents</H2>
              <P>
                PaperPilot reads <strong className="text-foreground">invoices, receipts, bank statements and purchase orders</strong> in PDF, PNG, JPG or WebP. File
                types are checked from the file&apos;s contents, not its name, so a renamed file of another kind is refused.
              </P>
              <P>
                Each document is first identified, then its fields and line items are read, then it is checked. A document that isn&apos;t a business document, such as
                a photo or a letter, fails with a reason rather than producing made-up values.
              </P>
            </section>

            <section>
              <H2 id="checks">Checks</H2>
              <P>Three checks run on every document. If any of them fails, the document goes to Needs review instead of Ready.</P>
              <ul className="mt-4 space-y-3 text-[15px] leading-relaxed">
                <li>
                  <strong>Totals.</strong> <span className="text-muted">Line items are summed and compared with the printed subtotal (or total minus tax). Statements are rolled forward from the opening balance. Small rounding differences are allowed.</span>
                </li>
                <li>
                  <strong>Duplicates.</strong> <span className="text-muted">A document is flagged when another, non-rejected document has the same vendor and number, or the same vendor, date, currency and total.</span>
                </li>
                <li>
                  <strong>Confidence.</strong> <span className="text-muted">Every field carries a score from 0 to 1 and the text it was read from. Fields under 0.80 are highlighted for review. Edited fields count as 1.</span>
                </li>
              </ul>
            </section>

            <section>
              <H2 id="rules">Rules</H2>
              <P>
                A rule has a trigger (<Code>extracted</Code> or <Code>approved</Code>), one or more conditions joined by <em>all</em> or <em>any</em>, and one action.
              </P>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-surface p-4">
                  <p className="text-[13px] font-semibold">Conditions</p>
                  <ul className="mt-2 space-y-1 text-[13.5px] text-muted">
                    <li>Vendor: is, contains</li>
                    <li>Total: &gt;, ≥, &lt;, ≤, is (in a chosen currency)</li>
                    <li>Currency, category, document type: is, contains</li>
                    <li>Confidence: &gt;, ≥, &lt;, ≤, is</li>
                  </ul>
                </div>
                <div className="rounded-lg border border-border bg-surface p-4">
                  <p className="text-[13px] font-semibold">Actions</p>
                  <ul className="mt-2 space-y-1 text-[13.5px] text-muted">
                    <li>Send to Slack for approval</li>
                    <li>POST to your webhook</li>
                    <li>Approve automatically (only if every check passed)</li>
                    <li>Hold for manual review</li>
                    <li>Append to Google Sheets (preview)</li>
                  </ul>
                </div>
              </div>
              <P>Every match and delivery is written to the activity log on the Automations page, including failures and the HTTP status returned.</P>
            </section>

            <section>
              <H2 id="exports">Export formats</H2>
              <P>
                CSV gives one row per document. Excel adds a second sheet with one row per line item, linked by <Code>id</Code>. Choose approved documents only, or
                everything that has been read.
              </P>
              <div className="mt-5 overflow-hidden rounded-lg border border-border bg-surface">
                <table className="w-full text-[13.5px]">
                  <thead>
                    <tr className="border-b border-border bg-surface-2/60 text-left text-[12px] text-muted">
                      <th className="px-4 py-2 font-medium">Column</th>
                      <th className="px-4 py-2 font-medium">Contents</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {COLUMNS.map(([column, contents]) => (
                      <tr key={column}>
                        <td className="px-4 py-2 font-mono text-[12.5px] whitespace-nowrap">{column}</td>
                        <td className="px-4 py-2 text-muted">{contents}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <H2 id="webhooks">Webhooks</H2>
              <P>
                Add an endpoint under Automations, then either switch on <em>POST every approved document</em> or use it as a rule action. Deliveries are JSON with
                the export columns above plus <Code>line_items</Code>.
              </P>
              <CodeBlock title="Delivery" className="mt-5">
                {PAYLOAD}
              </CodeBlock>
              <P>
                If you set a signing secret, each delivery carries <Code>x-paperpilot-signature</Code>: <Code>sha256=</Code> followed by the hex HMAC-SHA256 of the raw
                body. Reject anything that doesn&apos;t match.
              </P>
              <CodeBlock title="verify.ts" className="mt-5">
                {VERIFY}
              </CodeBlock>
              <ul className="mt-5 list-disc space-y-1.5 pl-5 text-[14.5px] leading-relaxed text-muted marker:text-subtle">
                <li>Requests time out after 8 seconds. Redirects are not followed.</li>
                <li>Endpoints that resolve to private, loopback or link-local addresses are refused.</li>
                <li>
                  Event names: <Code>document.approved</Code>, <Code>document.extracted</Code> (rules with the extracted trigger) and <Code>test</Code>.
                </li>
              </ul>
            </section>

            <section>
              <H2 id="limits">Limits</H2>
              <div className="mt-5 overflow-hidden rounded-lg border border-border bg-surface">
                <table className="w-full text-[13.5px]">
                  <tbody className="divide-y divide-border/70">
                    {[
                      ["File size", "10 MB"],
                      ["PDF length", "10 pages"],
                      ["Files per upload", "10"],
                      ["Uploads", "20 files per 10 minutes per network address"],
                      ["Webhook test sends", "Rate limited per network address"],
                    ].map(([label, value]) => (
                      <tr key={label}>
                        <td className="px-4 py-2.5">{label}</td>
                        <td className="num px-4 py-2.5 text-right text-muted">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </article>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
