import { ArrowRight, FileSpreadsheet, MessageSquare, Sheet, Table, Webhook } from "lucide-react";

const RULES: Array<{ when: string; then: string; runs: string }> = [
  { when: "Vendor contains Cloudworks and total > ₦500,000", then: "Send to Slack #finance-approvals", runs: "5" },
  { when: "Receipt under ₦75,000 with confidence ≥ 90%", then: "Approve automatically", runs: "2" },
  { when: "Currency is GBP and total > £2,000", then: "Hold for manual review", runs: "3" },
  { when: "Approved invoice", then: "POST to your webhook", runs: "17" },
];

const DESTINATIONS = [
  { icon: Table, name: "CSV", detail: "One row per document", status: "Included" },
  { icon: FileSpreadsheet, name: "Excel", detail: "Documents and line-items sheets", status: "Included" },
  { icon: MessageSquare, name: "Slack", detail: "Approval requests to a channel", status: "Included" },
  { icon: Webhook, name: "Webhooks", detail: "Signed JSON for Zapier, Make or n8n", status: "Included" },
  { icon: Sheet, name: "Google Sheets", detail: "Append approved rows", status: "Preview" },
];

export function Automations() {
  return (
    <section className="border-t border-border bg-surface py-24 sm:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="max-w-[640px]">
          <p className="text-[13px] font-medium text-primary">Rules and exports</p>
          <h2 className="mt-3 text-[32px] leading-[1.08] font-semibold tracking-[-0.035em] text-balance sm:text-[38px]">
            Write the approval policy once. It runs on every document.
          </h2>
          <p className="mt-4 text-[15.5px] leading-relaxed text-muted">
            Rules read like your finance policy because that&apos;s what they are. Clean, small receipts go straight through. Large or unusual bills go to the
            person who signs them off.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="overflow-hidden rounded-lg border border-border">
            <div className="grid grid-cols-[minmax(0,1fr)_20px_minmax(0,0.8fr)_48px] gap-3 border-b border-border bg-surface-2/60 px-4 py-2 text-[11.5px] text-muted">
              <span>When</span>
              <span />
              <span>Then</span>
              <span className="text-right">Runs</span>
            </div>
            {RULES.map((rule) => (
              <div key={rule.when} className="grid grid-cols-[minmax(0,1fr)_20px_minmax(0,0.8fr)_48px] items-center gap-3 border-b border-border/70 px-4 py-3.5 text-[13.5px] last:border-0">
                <span>{rule.when}</span>
                <ArrowRight className="size-3.5 text-subtle" />
                <span className="font-medium">{rule.then}</span>
                <span className="num text-right text-muted">{rule.runs}</span>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-lg border border-border">
            <div className="border-b border-border bg-surface-2/60 px-4 py-2 text-[11.5px] text-muted">Where approved data goes</div>
            {DESTINATIONS.map((d) => (
              <div key={d.name} className="flex items-center gap-3 border-b border-border/70 px-4 py-3 last:border-0">
                <d.icon className="size-4 text-subtle" />
                <div className="min-w-0">
                  <p className="text-[13.5px] font-medium">{d.name}</p>
                  <p className="text-[12.5px] text-muted">{d.detail}</p>
                </div>
                <span className={d.status === "Preview" ? "ml-auto text-[12px] text-subtle" : "ml-auto text-[12px] text-success"}>{d.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
