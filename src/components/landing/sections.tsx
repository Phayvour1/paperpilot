import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  Bell,
  Braces,
  CopyX,
  FileSpreadsheet,
  Gauge,
  Inbox,
  Receipt,
  ScanText,
  ShieldCheck,
  ShoppingCart,
  Sigma,
  SlidersHorizontal,
  Upload,
  Webhook,
} from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { LinkButton } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

function SectionHeading({ eyebrow, title, children, center }: { eyebrow: string; title: ReactNode; children?: ReactNode; center?: boolean }) {
  return (
    <Reveal className={cn("max-w-2xl", center && "mx-auto text-center")}>
      <div className="font-mono text-[12px] font-medium tracking-[0.18em] text-primary uppercase">{eyebrow}</div>
      <h2 className="mt-3 text-[34px] leading-[1.05] font-semibold tracking-[-0.035em] text-balance sm:text-[44px]">{title}</h2>
      {children && <p className="mt-4 text-[17px] leading-relaxed text-pretty text-muted">{children}</p>}
    </Reveal>
  );
}

/* ------------------------------------------------------------ Integrations */

const INTEGRATIONS = [
  { name: "Google Sheets", className: "font-medium" },
  { name: "Excel", className: "font-bold tracking-tight" },
  { name: "QuickBooks", className: "font-semibold" },
  { name: "Xero", className: "font-display text-[30px] italic" },
  { name: "zapier", className: "font-black tracking-tight lowercase" },
  { name: "n8n", className: "font-mono font-bold" },
  { name: "Make", className: "font-extrabold tracking-[-0.04em]" },
  { name: "slack", className: "font-bold lowercase tracking-tight" },
  { name: "Webhooks", className: "font-mono text-[20px]" },
  { name: "CSV / XLSX", className: "font-mono text-[20px]" },
];

export function IntegrationsStrip() {
  const row = [...INTEGRATIONS, ...INTEGRATIONS];
  return (
    <section id="integrations" className="border-y border-border bg-surface/60 py-10">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <p className="text-center text-[13px] text-muted">Clean rows land where your team already works</p>
      </div>
      <div className="relative mt-6 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
        <div className="flex w-max animate-marquee items-center gap-14 pr-14 hover:[animation-play-state:paused]">
          {row.map((i, idx) => (
            <span key={`${i.name}-${idx}`} className={cn("text-[24px] whitespace-nowrap text-foreground/55 transition-colors hover:text-foreground", i.className)}>
              {i.name}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-6 text-center text-[11.5px] text-subtle">Text wordmarks for illustration — trademarks belong to their owners.</p>
    </section>
  );
}

/* ------------------------------------------------------------ How it works */

const STEPS = [
  { icon: Upload, title: "Upload", body: "Drag in PDFs, scans or phone photos — one file or a whole month's inbox. Size, page and rate limits keep costs predictable." },
  { icon: ScanText, title: "Extract", body: "Claude classifies each document, then reads it against a typed schema: every field comes back with a confidence score and the exact text it came from." },
  { icon: BadgeCheck, title: "Review", body: "A split-screen review puts the original next to the data. Low-confidence fields, totals that don't add up and duplicates are flagged before anyone approves." },
  { icon: FileSpreadsheet, title: "Export", body: "Approved documents flow to CSV, Excel, Google Sheets or any webhook — so Zapier, n8n and Make can take it from there." },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32">
      <SectionHeading eyebrow="How it works" title={<>From inbox to ledger in four steps.</>}>
        No templates, no zones to draw. PaperPilot reads documents the way your AP clerk does — then shows its work.
      </SectionHeading>
      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <Reveal key={s.title} delay={i * 0.08}>
            <div className="group relative h-full rounded-2xl border border-border bg-surface p-6 shadow-soft transition-shadow hover:shadow-lift">
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-xl bg-foreground text-background transition-colors group-hover:bg-primary group-hover:text-white">
                  <s.icon className="size-5" />
                </span>
                <span className="font-mono text-[13px] text-subtle">0{i + 1}</span>
              </div>
              <h3 className="mt-6 text-[19px] font-semibold tracking-tight">{s.title}</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{s.body}</p>
              {i < STEPS.length - 1 && <ArrowRight className="absolute top-1/2 -right-3 z-10 hidden size-5 -translate-y-1/2 rounded-full bg-background text-subtle lg:block" />}
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Features */

function Tile({ className, icon: Icon, title, body, children }: { className?: string; icon: typeof Gauge; title: string; body: string; children?: ReactNode }) {
  return (
    <Reveal className={cn("h-full", className)}>
      <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
        <div className="p-6 pb-4">
          <Icon className="size-5 text-primary" />
          <h3 className="mt-4 text-[18px] font-semibold tracking-tight">{title}</h3>
          <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">{body}</p>
        </div>
        {children && <div className="mt-auto px-6 pb-6">{children}</div>}
      </div>
    </Reveal>
  );
}

const CONF_ROWS = [
  ["Vendor", "Harbor & Pine Print Co.", 0.98],
  ["Invoice #", "HP-5521", 0.97],
  ["Due date", "2026-12-04", 0.58],
  ["Terms", "Net 30", 0.74],
  ["Total", "$2,430.00", 0.99],
] as const;

export function Features() {
  return (
    <section id="features" className="scroll-mt-20 border-t border-border bg-surface/40">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-32">
        <SectionHeading eyebrow="Features" title={<>Accuracy you can audit, not just trust.</>}>
          Every value is traceable to the page it came from, every anomaly is surfaced, and nothing leaves without a human (or a rule you wrote) saying yes.
        </SectionHeading>

        <div className="mt-14 grid gap-4 lg:grid-cols-6">
          <Tile className="lg:col-span-3" icon={Gauge} title="Field-level confidence" body="Each field carries its own score and source snippet. Anything under 80% is highlighted so reviewers check three fields, not thirty.">
            <div className="rounded-xl border border-border bg-background p-2">
              {CONF_ROWS.map(([label, value, c]) => (
                <div key={label} className={cn("flex items-center gap-3 rounded-lg px-3 py-2 text-[13px]", c < 0.8 && "bg-warning-soft")}>
                  <span className="w-20 text-muted">{label}</span>
                  <span className="flex-1 truncate font-medium tabular">{value}</span>
                  <span className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-border sm:block">
                    <span className={cn("block h-full rounded-full", c < 0.8 ? "bg-warning" : "bg-success")} style={{ width: `${c * 100}%` }} />
                  </span>
                  <span className={cn("w-9 text-right font-mono text-[12px]", c < 0.8 ? "text-warning" : "text-success")}>{Math.round(c * 100)}%</span>
                </div>
              ))}
            </div>
          </Tile>

          <Tile className="lg:col-span-3" icon={Sigma} title="Catches what tired eyes miss" body="Line items are re-added and compared to the printed subtotal, bank statements are rolled forward, and every document is checked against your history for duplicates.">
            <div className="space-y-2.5">
              <div className="flex items-start gap-3 rounded-xl border border-warning-border bg-warning-soft p-3.5 text-[13px] text-warning">
                <Sigma className="mt-0.5 size-4 shrink-0" />
                <span>
                  <b>Totals mismatch</b> — line items sum to $2,340.00 but the document says $2,430.00 (off by $90.00).
                </span>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-danger/25 bg-danger-soft p-3.5 text-[13px] text-danger">
                <CopyX className="mt-0.5 size-4 shrink-0" />
                <span>
                  <b>Possible duplicate</b> — same vendor and invoice number as KA-INV-1187, received 18 Nov.
                </span>
              </div>
            </div>
          </Tile>

          <Tile className="lg:col-span-2" icon={SlidersHorizontal} title="Automation rules" body="Route documents with plain-language rules — no code, no Zap per vendor.">
            <div className="rounded-xl border border-border bg-background p-3.5 font-mono text-[12px] leading-6">
              <span className="text-primary">when</span> vendor <span className="text-muted">contains</span> “Cloudworks”
              <br />
              <span className="text-primary">and</span> total <span className="text-muted">&gt;</span> ₦500,000
              <br />
              <span className="text-success">→</span> send to <span className="rounded bg-accent px-1 text-accent-ink">#finance-approvals</span>
            </div>
          </Tile>

          <Tile className="lg:col-span-2" icon={Webhook} title="Exports & webhooks" body="Real CSV and Excel downloads, Google Sheets sync, and signed JSON webhooks for Zapier, n8n and Make.">
            <div className="flex flex-wrap gap-2">
              {["CSV", "XLSX", "Google Sheets", "Webhook · HMAC", "Slack"].map((t) => (
                <Badge key={t} tone="neutral" className="text-[12px]">
                  {t}
                </Badge>
              ))}
            </div>
          </Tile>

          <Tile className="lg:col-span-2" icon={ShieldCheck} title="Guardrails built in" body="File size and page caps, per-IP rate limits, magic-byte type checks, SSRF-safe webhooks and a demo mode that never burns tokens.">
            <div className="flex items-center gap-2 text-[12.5px] text-muted">
              <Bell className="size-3.5" /> Every action lands in an audit trail.
            </div>
          </Tile>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- Document types */

const DOC_TYPES = [
  { icon: Inbox, name: "Invoices", sample: "/samples/cloudworks-lagos-invoice-CWL-2026-0418.pdf", fields: ["Vendor & tax ID", "Invoice / due dates", "Line items", "Subtotal, tax, total", "Payment terms"] },
  { icon: Receipt, name: "Receipts", sample: "/samples/bukka-republic-receipt-photo.png", fields: ["Merchant & address", "Date & receipt no.", "Items & quantities", "VAT and total", "Payment method"] },
  { icon: Banknote, name: "Bank statements", sample: "/samples/meridian-trust-statement-nov-2026.pdf", fields: ["Bank & account", "Statement period", "Every transaction", "Opening / closing", "Balance roll-forward"] },
  { icon: ShoppingCart, name: "Purchase orders", sample: "/samples/brightline-purchase-order-PO-2026-0342.pdf", fields: ["Supplier & buyer", "PO number", "Delivery date", "Ordered items", "Order total"] },
];

export function DocumentTypes() {
  return (
    <section id="documents" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <SectionHeading eyebrow="Supported documents" title={<>Four document types. Any layout. Any currency.</>}>
          Scanned, digital or photographed on a phone — naira, dollars, pounds or euros.
        </SectionHeading>
      </div>
      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {DOC_TYPES.map((d, i) => (
          <Reveal key={d.name} delay={i * 0.06}>
            <div className="flex h-full flex-col rounded-2xl border border-border bg-surface p-6 shadow-soft">
              <d.icon className="size-6 text-foreground" />
              <h3 className="mt-5 text-[18px] font-semibold tracking-tight">{d.name}</h3>
              <ul className="mt-4 space-y-2 text-[14px] text-muted">
                {d.fields.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-primary" />
                    {f}
                  </li>
                ))}
              </ul>
              <a href={d.sample} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                View a sample <ArrowUpRight className="size-3.5" />
              </a>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------- Stats */

const STATS = [
  { value: "4", label: "document types, classified automatically" },
  { value: "12+", label: "fields per invoice, each with confidence" },
  { value: "2", label: "anomaly checks on every document" },
  { value: "0", label: "templates or zones to configure" },
];

export function Stats() {
  return (
    <section className="border-y border-border bg-foreground text-background">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-10 px-5 py-16 sm:px-8 lg:grid-cols-4">
        {STATS.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.06} className="px-2 lg:border-l lg:border-background/15 lg:px-8 first:lg:border-l-0">
            <div className="font-display text-[64px] leading-none tracking-tight sm:text-[76px]">{s.value}</div>
            <div className="mt-3 max-w-[200px] text-[14px] leading-snug text-background/65">{s.label}</div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- Developers */

export function Developers() {
  return (
    <section id="developers" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32">
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <SectionHeading eyebrow="For developers" title={<>Typed end to end. Easy to extend.</>}>
            Schemas are plain zod. Outputs are validated and retried on failure. Storage sits behind a repository interface, and every approval can POST a signed payload to your own systems.
          </SectionHeading>
          <Reveal delay={0.1}>
            <ul className="mt-8 space-y-3 text-[15px]">
              {[
                "Classify → extract with Claude structured outputs",
                "Field confidence + verbatim source text",
                "HMAC-signed webhooks with SSRF protection",
                "Demo mode with precomputed results — no API key needed",
              ].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="flex size-5 items-center justify-center rounded-full bg-accent text-accent-ink">
                    <BadgeCheck className="size-3.5" />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
        <Reveal delay={0.1}>
          <div className="overflow-hidden rounded-2xl border border-[#232835] bg-[#0b0e14] text-[#d6dae3] shadow-lift">
            <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
              <span className="size-2.5 rounded-full bg-[#ff5f57]" />
              <span className="size-2.5 rounded-full bg-[#febc2e]" />
              <span className="size-2.5 rounded-full bg-[#28c840]" />
              <span className="ml-3 flex items-center gap-1.5 font-mono text-[12px] text-white/50">
                <Braces className="size-3.5" /> lib/extraction/schemas.ts
              </span>
            </div>
            <pre className="overflow-x-auto p-5 font-mono text-[12.5px] leading-[1.7]">
              <code>
                <span className="text-[#c792ea]">const</span> money = (d: <span className="text-[#ffcb6b]">string</span>) =&gt;{"\n"}
                {"  "}z.<span className="text-[#82aaff]">object</span>({"{"}
                {"\n"}
                {"    "}value: z.<span className="text-[#82aaff]">number</span>().<span className="text-[#82aaff]">nullable</span>(),{"\n"}
                {"    "}confidence: z.<span className="text-[#82aaff]">number</span>(),{"\n"}
                {"    "}source_text: z.<span className="text-[#82aaff]">string</span>().<span className="text-[#82aaff]">nullable</span>(),{"\n"}
                {"  "}
                {"}"});{"\n\n"}
                <span className="text-[#c792ea]">export const</span> <span className="text-[#ffcb6b]">InvoiceSchema</span> = z.<span className="text-[#82aaff]">object</span>({"{"}
                {"\n"}
                {"  "}fields: z.<span className="text-[#82aaff]">object</span>({"{"} vendorName, documentNumber, issueDate,{"\n"}
                {"    "}dueDate, currency, subtotal: <span className="text-[#82aaff]">money</span>(<span className="text-[#c3e88d]">&quot;Subtotal&quot;</span>), … {"}"}),{"\n"}
                {"  "}line_items: z.<span className="text-[#82aaff]">array</span>(lineItem),{"\n"}
                {"  "}category: z.<span className="text-[#82aaff]">enum</span>(SPEND_CATEGORIES),{"\n"}
                {"}"});{"\n\n"}
                <span className="text-white/40">{"// classify, then extract with the schema for that type"}</span>
                {"\n"}
                <span className="text-[#c792ea]">const</span> res = <span className="text-[#c792ea]">await</span> client.beta.messages.<span className="text-[#82aaff]">parse</span>({"{"}
                {"\n"}
                {"  "}model: <span className="text-[#c3e88d]">&quot;claude-opus-5-5&quot;</span>,{"\n"}
                {"  "}output_config: {"{"} format: <span className="text-[#82aaff]">betaZodOutputFormat</span>(InvoiceSchema) {"}"},{"\n"}
                {"  "}messages: [{"{"} role: <span className="text-[#c3e88d]">&quot;user&quot;</span>, content: [pdfBlock, instruction] {"}"}],{"\n"}
                {"}"});
              </code>
            </pre>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------- CTA */

export function FinalCta() {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
      <Reveal>
        <div className="relative overflow-hidden rounded-[28px] bg-primary px-6 py-16 text-center text-white sm:px-16 sm:py-24 dark:bg-[#1b2370]">
          <div className="bg-grid absolute inset-0 opacity-40 [--grid-line:rgb(255_255_255/0.09)]" />
          <div className="absolute -top-24 left-1/2 h-64 w-[640px] -translate-x-1/2 rounded-full bg-accent/30 blur-3xl" />
          <div className="relative">
            <h2 className="mx-auto max-w-3xl text-[40px] leading-[1.02] font-semibold tracking-[-0.04em] text-balance sm:text-[60px]">
              Stop retyping invoices. <span className="font-display font-normal italic">Start approving them.</span>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-[17px] text-white/75">Open the live demo, drop in the eight sample documents and watch them turn into clean, reviewable data.</p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <LinkButton href="/app" variant="accent" size="xl">
                Try the live demo <ArrowRight />
              </LinkButton>
              <LinkButton href="/app/insights" size="xl" className="border border-white/25 bg-white/10 text-white hover:bg-white/20">
                See spend insights
              </LinkButton>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 text-[13px] text-muted sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <Logo className="text-foreground" />
          <span className="hidden sm:inline">AI document extraction & automation</span>
        </div>
        <p className="max-w-md md:text-right">
          PaperPilot is a portfolio demo product. All companies, people and sample documents are fictional. Built with Next.js, TypeScript and the Claude API.
        </p>
      </div>
    </footer>
  );
}
