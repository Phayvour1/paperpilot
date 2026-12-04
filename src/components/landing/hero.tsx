import { ArrowRight } from "lucide-react";
import { openSampleWorkspace } from "@/app/(auth)/actions";
import { Button, LinkButton } from "@/components/ui/button";
import { LedgerPreview } from "./ledger-preview";

export function Hero() {
  return (
    <section className="relative bg-surface">
      <div className="mx-auto max-w-[1200px] px-5 pt-16 sm:px-8 lg:pt-24">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end">
          <h1 className="max-w-[820px] text-[42px] leading-[1.02] font-semibold tracking-[-0.045em] text-balance sm:text-[58px] lg:text-[68px]">
            Every invoice checked before it reaches your books.
          </h1>
          <div>
            <p className="text-[16.5px] leading-relaxed text-muted">
              PaperPilot reads invoices, receipts, bank statements and purchase orders. It re-adds every total, catches bills you&apos;ve already paid,
              and only sends approved rows on to your ledger.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <LinkButton href="/signup" size="lg">
                Create free account <ArrowRight />
              </LinkButton>
              <form action={openSampleWorkspace}>
                <Button type="submit" variant="outline" size="lg">
                  Open the sample company
                </Button>
              </form>
            </div>
            <p className="mt-3 text-[12.5px] text-subtle">Free for 50 documents a month. PDFs, scans and phone photos.</p>
          </div>
        </div>
      </div>

      <div className="relative mt-14 lg:mt-16">
        <div className="absolute inset-x-0 top-1/2 bottom-0 bg-ink" aria-hidden />
        <div className="relative mx-auto max-w-[1200px] px-5 pb-16 sm:px-8">
          <LedgerPreview />
          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-8 text-ink-foreground lg:grid-cols-4">
            {[
              ["4 document types", "Invoices, receipts, bank statements, purchase orders"],
              ["₦ $ £ €", "Amounts kept in the currency they were billed in"],
              ["Every field scored", "Confidence and the exact words it was read from"],
              ["Nothing auto-posts", "Rows leave only after approval, by you or a rule"],
            ].map(([title, body]) => (
              <div key={title} className="border-l border-ink-border pl-4">
                <dt className="text-[14.5px] font-semibold">{title}</dt>
                <dd className="mt-1 text-[13.5px] leading-relaxed text-ink-muted">{body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
