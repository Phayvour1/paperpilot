import { Check } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const PLANS = [
  {
    name: "Starter",
    price: "$0",
    period: "per month",
    blurb: "For a founder doing the books on Sunday night.",
    documents: "50 documents a month",
    features: ["All four document types", "Totals, duplicate and confidence checks", "CSV and Excel export"],
    cta: "Start free",
  },
  {
    name: "Team",
    price: "$79",
    period: "per month",
    blurb: "For a finance team clearing a monthly payables run.",
    documents: "1,000 documents a month",
    features: ["Everything in Starter", "Approval rules", "Slack approvals and signed webhooks", "Activity log for every delivery"],
    cta: "Start 14-day trial",
    recommended: true,
  },
  {
    name: "Scale",
    price: "$249",
    period: "per month",
    blurb: "For bookkeeping firms running many clients.",
    documents: "5,000 documents a month",
    features: ["Everything in Team", "Larger files and longer PDFs", "Priority support with a named contact"],
    cta: "Start 14-day trial",
  },
];

export function PricingTable() {
  return (
    <div className="grid overflow-hidden rounded-lg border border-border bg-surface lg:grid-cols-3">
      {PLANS.map((plan, index) => (
        <div key={plan.name} className={cn("flex flex-col p-6 sm:p-7", index > 0 && "border-t border-border lg:border-t-0 lg:border-l", plan.recommended && "bg-surface-2/50")}>
          <div className="flex items-center justify-between">
            <p className="text-[15px] font-semibold">{plan.name}</p>
            {plan.recommended && <span className="rounded-sm bg-foreground px-1.5 py-px text-[11px] font-medium text-background">Recommended</span>}
          </div>
          <p className="mt-1 text-[13.5px] text-muted">{plan.blurb}</p>
          <p className="mt-6 flex items-baseline gap-1.5">
            <span className="num text-[38px] font-medium tracking-[-0.04em]">{plan.price}</span>
            <span className="text-[13px] text-muted">{plan.period}</span>
          </p>
          <p className="mt-1 text-[13.5px] font-medium">{plan.documents}</p>
          <LinkButton href="/signup" variant={plan.recommended ? "primary" : "outline"} className="mt-6 w-full">
            {plan.cta}
          </LinkButton>
          <ul className="mt-6 space-y-2.5 text-[13.5px]">
            {plan.features.map((feature) => (
              <li key={feature} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2.25} />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
