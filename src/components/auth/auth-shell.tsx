import { AlertTriangle, Check } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";

const LINES: Array<[string, string, string]> = [
  ["Trade show banners, retractable", "4", "740.00"],
  ["Product brochures, A4 tri-fold", "1", "1,150.00"],
  ["Business cards, 350gsm matte", "6", "270.00"],
  ["Design proofs & colour matching", "2", "180.00"],
];

/** Split layout: the form on the left, a worked example of a caught error on the right. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,600px)]">
      <div className="flex flex-col px-6 py-6 sm:px-10">
        <Link href="/" aria-label="PaperPilot home" className="w-fit">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-12">{children}</div>
        <p className="text-[12px] text-subtle">
          <Link href="/security" className="hover:text-foreground">Security</Link>
          <span className="mx-2">·</span>
          <Link href="/docs" className="hover:text-foreground">API docs</Link>
          <span className="mx-2">·</span>
          <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
        </p>
      </div>

      <aside className="hidden flex-col justify-between bg-ink p-12 text-ink-foreground lg:flex">
        <div>
          <p className="num text-[12px] text-ink-muted">HP-5521 · Harbor &amp; Pine Print Co.</p>
          <h2 className="mt-4 max-w-[440px] text-[30px] leading-[1.12] font-semibold tracking-[-0.025em]">
            The vendor billed $2,430. The work added up to $2,340.
          </h2>
          <p className="mt-3 max-w-[420px] text-[14.5px] leading-relaxed text-ink-muted">
            PaperPilot re-adds every line before anything reaches your books, so a $90 slip gets a question instead of a payment.
          </p>
        </div>

        <div className="mt-10 overflow-hidden rounded-lg border border-ink-border bg-ink-2">
          <div className="grid grid-cols-[1fr_48px_96px] border-b border-ink-border px-4 py-2 text-[11.5px] text-ink-muted">
            <span>Line item</span>
            <span className="text-right">Qty</span>
            <span className="text-right">Amount</span>
          </div>
          {LINES.map(([label, qty, amount]) => (
            <div key={label} className="grid grid-cols-[1fr_48px_96px] border-b border-ink-border/60 px-4 py-2.5 text-[13px]">
              <span>{label}</span>
              <span className="num text-right text-ink-muted">{qty}</span>
              <span className="num text-right">{amount}</span>
            </div>
          ))}
          <div className="space-y-1.5 px-4 py-3 text-[13px]">
            <div className="flex justify-between">
              <span className="text-ink-muted">Sum of lines</span>
              <span className="num">2,340.00</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Printed subtotal</span>
              <span className="num">2,430.00</span>
            </div>
          </div>
          <div className="flex items-center gap-2 border-t border-ink-border bg-[#2a1f0c] px-4 py-2.5 text-[12.5px] text-[#f5c46b]">
            <AlertTriangle className="size-3.5" />
            Totals don&apos;t reconcile. Off by <span className="num">90.00</span>. Held for review.
          </div>
        </div>

        <ul className="mt-8 grid grid-cols-3 gap-4 text-[12.5px] text-ink-muted">
          {["Maths re-checked", "Duplicates caught", "Nothing posts unapproved"].map((item) => (
            <li key={item} className="flex items-start gap-1.5">
              <Check className="mt-0.5 size-3.5 shrink-0 text-ink-foreground" /> {item}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
