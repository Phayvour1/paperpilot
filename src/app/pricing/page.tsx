import { Check, Minus } from "lucide-react";
import type { Metadata } from "next";
import { Faq } from "@/components/landing/faq";
import { PricingTable } from "@/components/landing/pricing-table";
import { PageIntro } from "@/components/site/page-intro";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = { title: "Pricing" };

type Cell = boolean | string;
const MATRIX: Array<[string, Cell, Cell, Cell]> = [
  ["Documents per month", "50", "1,000", "5,000"],
  ["Invoices, receipts, statements, POs", true, true, true],
  ["Totals, duplicate and confidence checks", true, true, true],
  ["Side-by-side review with source highlighting", true, true, true],
  ["CSV and Excel export", true, true, true],
  ["Spend reporting across currencies", true, true, true],
  ["Approval rules", false, true, true],
  ["Slack approval requests", false, true, true],
  ["Signed webhooks", false, true, true],
  ["Largest file", "10 MB", "10 MB", "25 MB"],
  ["Longest PDF", "10 pages", "10 pages", "40 pages"],
  ["Support", "Email", "Email", "Named contact"],
];

function Value({ value }: { value: Cell }) {
  if (value === true) return <Check className="mx-auto size-4 text-primary" strokeWidth={2.25} aria-label="Included" />;
  if (value === false) return <Minus className="mx-auto size-4 text-subtle" aria-label="Not included" />;
  return <span className="num text-[13px]">{value}</span>;
}

export default function PricingPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <PageIntro eyebrow="Pricing" title="Pay for the paperwork, not the people.">
          Every plan runs every check on every document. Plans differ by how many documents you process each month. Extra documents on Team and Scale are
          $0.08 each.
        </PageIntro>
        <section className="mx-auto max-w-[1200px] px-5 py-14 sm:px-8">
          <PricingTable />

          <h2 className="mt-20 text-[24px] font-semibold tracking-[-0.025em]">Compare plans</h2>
          <div className="mt-6 overflow-x-auto rounded-lg border border-border bg-surface">
            <table className="w-full min-w-[640px] text-[13.5px]">
              <thead>
                <tr className="border-b border-border bg-surface-2/60 text-[12.5px] text-muted">
                  <th className="px-4 py-2.5 text-left font-medium" />
                  {["Starter", "Team", "Scale"].map((plan) => (
                    <th key={plan} className="w-[160px] px-4 py-2.5 text-center font-medium text-foreground">
                      {plan}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {MATRIX.map(([label, ...values]) => (
                  <tr key={label}>
                    <td className="px-4 py-2.5">{label}</td>
                    {values.map((value, index) => (
                      <td key={index} className="px-4 py-2.5 text-center">
                        <Value value={value} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="mt-20 text-[24px] font-semibold tracking-[-0.025em]">Questions</h2>
          <div className="mt-6">
            <Faq />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
