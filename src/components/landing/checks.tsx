import { AlertTriangle, CopyX, Sigma } from "lucide-react";

function Totals() {
  const lines: Array<[string, string]> = [
    ["Banners × 4", "740.00"],
    ["Brochures × 1", "1,150.00"],
    ["Business cards × 6", "270.00"],
    ["Design proofs × 2", "180.00"],
  ];
  return (
    <div className="rounded-md border border-ink-border bg-ink-2 text-[12.5px]">
      {lines.map(([label, value]) => (
        <div key={label} className="flex justify-between border-b border-ink-border/60 px-3 py-1.5">
          <span className="text-ink-muted">{label}</span>
          <span className="num">{value}</span>
        </div>
      ))}
      <div className="flex justify-between px-3 py-1.5 font-medium">
        <span>Lines add up to</span>
        <span className="num">2,340.00</span>
      </div>
      <div className="flex justify-between px-3 pb-2 font-medium text-[#f5c46b]">
        <span>Invoice says</span>
        <span className="num">2,430.00</span>
      </div>
    </div>
  );
}

function Duplicate() {
  const docs: Array<[string, string]> = [
    ["kestrel-analytics-invoice-KA-INV-1187.pdf", "Original invoice"],
    ["kestrel-analytics-KA-INV-1187-payment-reminder.pdf", "Payment reminder"],
  ];
  return (
    <div className="space-y-1.5">
      {docs.map(([file, when]) => (
        <div key={file} className="rounded-md border border-ink-border bg-ink-2 px-3 py-2">
          <p className="truncate font-mono text-[11.5px]">{file}</p>
          <p className="mt-1 flex justify-between text-[12px] text-ink-muted">
            <span>{when}</span>
            <span className="num text-ink-foreground">£5,880.00</span>
          </p>
        </div>
      ))}
      <p className="flex items-center gap-1.5 pt-1 text-[12px] text-[#ff8f9a]">
        <CopyX className="size-3.5" /> Same vendor, number and amount
      </p>
    </div>
  );
}

function Confidence() {
  const fields: Array<[string, string, number]> = [
    ["Vendor", "Bukka Republic Café", 97],
    ["Address", "12 Akin Adesola St", 62],
    ["Receipt no.", "R-0932", 77],
    ["Date", "21 Nov 2026", 92],
    ["VAT (7.5%)", "4,125.00", 71],
    ["Total", "59,125.00", 95],
  ];
  return (
    <div className="rounded-md border border-ink-border bg-ink-2 text-[12.5px]">
      {fields.map(([label, value, score]) => {
        const low = score < 80;
        return (
          <div key={label} className="grid grid-cols-[78px_1fr_38px] items-center gap-2 border-b border-ink-border/60 px-3 py-1.5 last:border-0">
            <span className="text-ink-muted">{label}</span>
            <span className={low ? "num rounded-sm bg-[#2a1f0c] px-1 text-[#f5c46b]" : "num"}>{value}</span>
            <span className={low ? "num text-right text-[#f5c46b]" : "num text-right text-ink-muted"}>{score}%</span>
          </div>
        );
      })}
    </div>
  );
}

const CHECKS = [
  {
    icon: Sigma,
    title: "The maths, re-done",
    body: "Line items are added up again and compared with the subtotal and total printed on the page. Bank statements are rolled forward from the opening balance.",
    visual: <Totals />,
  },
  {
    icon: CopyX,
    title: "Bills you've already seen",
    body: "Vendors re-send invoices as reminders. A document with the same vendor and number, or the same vendor, date and amount, as an earlier one is held before it can be paid twice.",
    visual: <Duplicate />,
  },
  {
    icon: AlertTriangle,
    title: "Only the doubtful fields",
    body: "Each value carries a confidence score. Smudged receipts and odd layouts get the shaky fields highlighted, so a reviewer checks three values instead of thirteen.",
    visual: <Confidence />,
  },
];

export function Checks() {
  return (
    <section id="product" className="scroll-mt-14 bg-ink py-24 text-ink-foreground sm:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
          <h2 className="max-w-[560px] text-[34px] leading-[1.06] font-semibold tracking-[-0.035em] text-balance sm:text-[44px]">
            Reading the document is the easy part.
          </h2>
          <p className="max-w-[480px] text-[16px] leading-relaxed text-ink-muted">
            Plenty of tools can pull text off a PDF. PaperPilot runs three checks on everything it reads, and anything that fails waits for a person.
          </p>
        </div>
        <div className="mt-14 grid gap-px overflow-hidden rounded-lg border border-ink-border bg-ink-border lg:grid-cols-3">
          {CHECKS.map((check) => (
            <div key={check.title} className="flex flex-col bg-ink p-6">
              <check.icon className="size-5 text-[#8fa2ff]" />
              <h3 className="mt-4 text-[18px] font-semibold tracking-[-0.015em]">{check.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">{check.body}</p>
              <div className="mt-6 flex-1 content-end">{check.visual}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
