import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { openSampleWorkspace } from "@/app/(auth)/actions";
import { Button, LinkButton } from "@/components/ui/button";
import { Faq } from "./faq";
import { PricingTable } from "./pricing-table";

export function PricingPreview() {
  return (
    <section className="border-t border-border bg-surface py-24 sm:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium text-primary">Pricing</p>
            <h2 className="mt-3 text-[32px] leading-[1.08] font-semibold tracking-[-0.035em] sm:text-[38px]">Priced per document, not per seat.</h2>
          </div>
          <Link href="/pricing" className="text-[14px] font-medium text-primary hover:underline">
            Compare plans
          </Link>
        </div>
        <div className="mt-10">
          <PricingTable />
        </div>
      </div>
    </section>
  );
}

export function FaqSection() {
  return (
    <section className="py-24 sm:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <h2 className="text-[32px] leading-[1.08] font-semibold tracking-[-0.035em] sm:text-[38px]">Questions finance teams ask</h2>
        <div className="mt-10">
          <Faq />
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="bg-ink text-ink-foreground">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-5 py-20 sm:px-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="max-w-[640px] text-[34px] leading-[1.06] font-semibold tracking-[-0.035em] text-balance sm:text-[44px]">
            Stop retyping invoices. Start approving them.
          </h2>
          <p className="mt-4 max-w-[520px] text-[15.5px] leading-relaxed text-ink-muted">Upload last month&apos;s pile and see what it catches. Free for your first 50 documents.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <LinkButton href="/signup" size="lg">
            Create free account <ArrowRight />
          </LinkButton>
          <form action={openSampleWorkspace}>
            <Button type="submit" variant="on-ink" size="lg">
              Open the sample company
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
