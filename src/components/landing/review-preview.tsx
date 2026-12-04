import { Check, CornerDownLeft } from "lucide-react";
import { cn } from "@/lib/utils";

const FIELDS: Array<{ label: string; value: string; score: number; active?: boolean }> = [
  { label: "Vendor", value: "Cloudworks Lagos Ltd", score: 97 },
  { label: "Tax ID", value: "TIN 10293847-0001", score: 94 },
  { label: "Invoice no.", value: "CWL-2026-0418", score: 98 },
  { label: "Issued", value: "12 Nov 2026", score: 99 },
  { label: "Due", value: "26 Nov 2026", score: 97, active: true },
  { label: "Terms", value: "Net 14", score: 99 },
  { label: "Subtotal", value: "₦1,670,000.00", score: 98 },
  { label: "VAT 7.5%", value: "₦125,250.00", score: 95 },
  { label: "Total", value: "₦1,795,250.00", score: 99 },
];

const ITEMS: Array<[string, string, string]> = [
  ["Managed Kubernetes cluster (3 nodes), November", "1", "950,000.00"],
  ["Object storage, 4 TB tier", "4", "180,000.00"],
  ["24/7 SRE support retainer", "1", "540,000.00"],
];

function Paper() {
  return (
    <div className="h-full bg-[#ecebe7] p-5 dark:bg-[#1a1d22]">
      <div className="mx-auto max-w-[400px] bg-white p-6 text-[10.5px] leading-snug text-[#1b1f26] shadow-[0_1px_3px_rgb(0_0_0/0.12)]">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[13px] font-bold tracking-tight text-[#0e5a8a]">Cloudworks Lagos Ltd</p>
            <p className="mt-1 text-[#5b616b]">Plot 7B Ozumba Mbadiwe Avenue</p>
            <p className="text-[#5b616b]">Victoria Island, Lagos</p>
          </div>
          <p className="text-[15px] font-semibold tracking-[0.12em] text-[#5b616b]">INVOICE</p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div>
            <p className="text-[9px] tracking-wide text-[#8a8f98] uppercase">Bill to</p>
            <p className="font-semibold">Brightline Logistics Ltd</p>
          </div>
          <div className="space-y-0.5 text-right">
            <p>
              <span className="text-[#8a8f98]">No. </span>CWL-2026-0418
            </p>
            <p>
              <span className="text-[#8a8f98]">Date </span>12 Nov 2026
            </p>
            <p>
              <span className="text-[#8a8f98]">Due </span>
              <span className="rounded-[2px] bg-[#ffe58a] px-0.5 outline outline-2 outline-[#f2c21b]">26 Nov 2026</span>
            </p>
          </div>
        </div>
        <table className="mt-5 w-full">
          <thead>
            <tr className="border-b border-[#d8d9dc] text-left text-[9px] text-[#8a8f98] uppercase">
              <th className="pb-1 font-medium">Description</th>
              <th className="pb-1 text-right font-medium">Qty</th>
              <th className="pb-1 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {ITEMS.map(([label, qty, amount]) => (
              <tr key={label} className="border-b border-[#eceef0]">
                <td className="py-1.5 pr-2">{label}</td>
                <td className="py-1.5 text-right">{qty}</td>
                <td className="py-1.5 text-right">{amount}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 ml-auto w-[170px] space-y-0.5">
          <p className="flex justify-between">
            <span className="text-[#8a8f98]">Subtotal</span>1,670,000.00
          </p>
          <p className="flex justify-between">
            <span className="text-[#8a8f98]">VAT 7.5%</span>125,250.00
          </p>
          <p className="flex justify-between border-t border-[#d8d9dc] pt-1 font-semibold">
            <span>Total NGN</span>1,795,250.00
          </p>
        </div>
      </div>
    </div>
  );
}

export function ReviewPreview() {
  return (
    <section className="py-24 sm:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-16">
          <div className="lg:pt-6">
            <p className="text-[13px] font-medium text-primary">Review</p>
            <h2 className="mt-3 text-[32px] leading-[1.08] font-semibold tracking-[-0.035em] text-balance sm:text-[38px]">
              Check a document in the time it takes to read it.
            </h2>
            <p className="mt-4 text-[15.5px] leading-relaxed text-muted">
              The original sits next to what was read from it. Point at any field and the words it came from light up on the page. Fix a value, approve,
              and the next document opens.
            </p>
            <ul className="mt-6 space-y-2.5 text-[14.5px]">
              {["Source highlighted for every field", "Line items editable like a spreadsheet", "Keyboard first: A to approve, J and K to move"].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <Check className="size-4 text-primary" strokeWidth={2.5} /> {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[0_24px_60px_-30px_rgb(15_20_30/0.3)]">
            <div className="flex items-center gap-3 border-b border-border px-4 py-2.5">
              <p className="num text-[12.5px] text-muted">cloudworks-invoice-CWL-2026-0418.pdf</p>
              <span className="ml-auto rounded-sm bg-primary-soft px-1.5 py-px text-[11.5px] font-medium text-primary">Ready to approve</span>
            </div>
            <div className="grid md:grid-cols-[minmax(0,1fr)_300px]">
              <div className="hidden border-r border-border md:block">
                <Paper />
              </div>
              <div className="flex flex-col">
                <dl className="divide-y divide-border/70 text-[12.5px]">
                  {FIELDS.map((field) => (
                    <div key={field.label} className={cn("grid grid-cols-[82px_1fr_34px] items-center gap-2 px-4 py-2", field.active && "bg-primary-soft/70")}>
                      <dt className="text-muted">{field.label}</dt>
                      <dd className={cn("truncate font-medium", /\d/.test(field.value) && "num")}>{field.value}</dd>
                      <dd className="num text-right text-[11.5px] text-success">{field.score}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-auto flex items-center gap-2 border-t border-border p-3">
                  <span className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md bg-success text-[12.5px] font-medium text-white dark:text-background">
                    Approve <kbd className="rounded-sm bg-white/20 px-1 font-mono text-[10.5px]">A</kbd>
                  </span>
                  <span className="flex h-8 items-center gap-1.5 rounded-md border border-border-strong px-3 text-[12.5px] font-medium">
                    Save <CornerDownLeft className="size-3" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
