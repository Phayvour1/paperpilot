"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, FileText, Sheet, Sparkles } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const FIELDS = [
  { label: "Vendor", value: "Cloudworks Lagos Ltd", confidence: 0.99 },
  { label: "Invoice #", value: "CWL-2026-0418", confidence: 0.98 },
  { label: "Issue date", value: "2026-11-12", confidence: 0.97 },
  { label: "Due date", value: "2026-11-26", confidence: 0.64 },
  { label: "Total", value: "₦1,795,250.00", confidence: 0.99 },
] as const;

const STEP_MS = 900;
const TOTAL_STEPS = FIELDS.length + 4; // fields, then reconcile, then sync, then hold

/** Wraps a piece of the mini-document and outlines it while it is being "read". */
function Read({ index, step, children, className }: { index: number; step: number; children: ReactNode; className?: string }) {
  const active = step === index + 1;
  const done = step > index;
  const low = FIELDS[index].confidence < 0.8;
  return (
    <span className={cn("relative inline-block", className)}>
      {children}
      <AnimatePresence>
        {done && (
          <motion.span
            initial={{ opacity: 0, scale: 1.15 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className={cn(
              "pointer-events-none absolute -inset-x-1.5 -inset-y-1 rounded-md border-[1.5px]",
              low ? "border-amber-500 bg-amber-400/15" : "border-primary bg-primary/10",
              active && "shadow-[0_0_0_4px_rgb(47_75_255/0.15)]",
            )}
          />
        )}
      </AnimatePresence>
    </span>
  );
}

function Confidence({ value }: { value: number }) {
  const low = value < 0.8;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-1.5 py-px font-mono text-[10.5px] font-medium",
        low ? "bg-warning-soft text-warning ring-1 ring-warning-border" : "bg-success-soft text-success",
      )}
    >
      {Math.round(value * 100)}%
    </span>
  );
}

export function HeroVisual() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s + 1) % (TOTAL_STEPS + 1)), STEP_MS);
    return () => clearInterval(id);
  }, []);

  const extracted = Math.min(step, FIELDS.length);
  const reconciled = step >= FIELDS.length + 1;
  const synced = step >= FIELDS.length + 2;
  const scanning = step >= 1 && step <= FIELDS.length;

  return (
    <div className="relative mx-auto h-[500px] w-full max-w-[600px] select-none sm:h-[540px]" aria-label="Animation: an invoice being turned into structured data" role="img">
      {/* glow */}
      <div className="absolute inset-x-10 top-16 bottom-10 rounded-[40px] bg-[radial-gradient(closest-side,rgb(47_75_255/0.22),transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,rgb(107_130_255/0.25),transparent)]" />

      {/* The paper document */}
      <motion.div
        initial={{ opacity: 0, y: 20, rotate: -6 }}
        animate={{ opacity: 1, y: 0, rotate: -4 }}
        transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
        className="absolute top-2 left-0 w-[300px] overflow-hidden rounded-xl border border-black/5 bg-white text-[#1c1d21] shadow-lift sm:w-[330px]"
      >
        <div className="bg-[#0F766E] px-5 py-4 text-white">
          <div className="flex items-end justify-between">
            <Read index={0} step={step}>
              <span className="text-[14px] font-bold">Cloudworks Lagos Ltd</span>
            </Read>
            <span className="text-[11px] font-light tracking-[0.2em]">INVOICE</span>
          </div>
          <div className="mt-1 text-[9px] opacity-80">Plot 7B Ozumba Mbadiwe Ave · Victoria Island</div>
        </div>
        <div className="grid grid-cols-2 gap-3 px-5 pt-4 text-[10px]">
          <div>
            <div className="text-[8px] tracking-widest text-gray-400 uppercase">Bill to</div>
            <div className="font-semibold">Brightline Logistics Ltd</div>
            <div className="text-gray-500">Lekki Phase 1, Lagos</div>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-500">Invoice No.</span>
              <Read index={1} step={step}>
                <b>CWL-2026-0418</b>
              </Read>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Issue date</span>
              <Read index={2} step={step}>
                <b>12 Nov 2026</b>
              </Read>
            </div>
            <div className="relative flex justify-between">
              <span className="text-gray-500">Due date</span>
              <Read index={3} step={step}>
                <b className="opacity-60 blur-[0.6px]">26 Nov 2026</b>
              </Read>
            </div>
          </div>
        </div>
        <div className="mx-5 mt-4 border-b-2 border-[#0F766E] pb-1 text-[8px] font-semibold tracking-widest text-[#0F766E] uppercase">Description · Qty · Amount</div>
        {[
          ["Managed Kubernetes cluster", "₦950,000.00"],
          ["Object storage, 4 TB tier", "₦180,000.00"],
          ["24/7 SRE support retainer", "₦540,000.00"],
        ].map(([d, a], i) => (
          <motion.div
            key={d}
            animate={{ backgroundColor: reconciled ? "rgba(201,244,88,0.35)" : "rgba(255,255,255,0)" }}
            transition={{ delay: reconciled ? i * 0.08 : 0 }}
            className="mx-5 flex justify-between border-b border-gray-100 py-1.5 text-[10px]"
          >
            <span>{d}</span>
            <span className="tabular">{a}</span>
          </motion.div>
        ))}
        <div className="mx-5 mt-2 mb-5 ml-auto w-[170px] space-y-1 text-[10px]">
          <div className="flex justify-between text-gray-500">
            <span>VAT (7.5%)</span>
            <span>₦125,250.00</span>
          </div>
          <div className="flex justify-between border-t-2 border-[#0F766E] pt-1 text-[12px] font-extrabold">
            <span>Total</span>
            <Read index={4} step={step}>
              <span>₦1,795,250.00</span>
            </Read>
          </div>
        </div>
        {/* scanning beam */}
        {scanning && (
          <motion.div
            key={`beam-${step}`}
            initial={{ top: "-10%" }}
            animate={{ top: "105%" }}
            transition={{ duration: STEP_MS / 1000, ease: "linear" }}
            className="pointer-events-none absolute inset-x-0 h-16 bg-gradient-to-b from-transparent via-primary/20 to-transparent"
          >
            <div className="absolute inset-x-0 top-1/2 h-px bg-primary/70 shadow-[0_0_12px_2px_rgb(47_75_255/0.6)]" />
          </motion.div>
        )}
      </motion.div>

      {/* Extracted data card */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
        className="absolute right-0 bottom-6 w-[310px] rounded-2xl border border-border bg-surface/95 shadow-lift backdrop-blur sm:w-[340px]"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2 text-[13px] font-semibold">
            <span className="flex size-6 items-center justify-center rounded-md bg-primary-soft text-primary">
              <Sparkles className="size-3.5" />
            </span>
            Extracted fields
          </div>
          <span className="rounded-full bg-surface-2 px-2 py-0.5 font-mono text-[10px] text-muted">invoice · 0.99</span>
        </div>
        <div className="divide-y divide-border">
          {FIELDS.map((f, i) => (
            <div key={f.label} className={cn("flex h-9 items-center gap-3 px-4 text-[12.5px]", f.confidence < 0.8 && i < extracted && "bg-warning-soft/60")}>
              <span className="w-[72px] shrink-0 text-muted">{f.label}</span>
              <span className="min-w-0 flex-1 truncate font-medium">
                <AnimatePresence mode="wait">
                  {i < extracted ? (
                    <motion.span key="v" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="tabular">
                      {f.value}
                    </motion.span>
                  ) : (
                    <motion.span key="s" exit={{ opacity: 0 }} className="skeleton inline-block h-2.5 w-24 rounded" />
                  )}
                </AnimatePresence>
              </span>
              {i < extracted && <Confidence value={f.confidence} />}
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3">
          <AnimatePresence mode="wait">
            {reconciled ? (
              <motion.span key="ok" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-1.5 text-[12px] font-medium text-success">
                <Check className="size-3.5" /> 3 line items reconcile
              </motion.span>
            ) : (
              <motion.span key="wait" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[12px] text-muted">
                Reading document…
              </motion.span>
            )}
          </AnimatePresence>
          <span className="text-[11px] text-subtle">1 field to verify</span>
        </div>
      </motion.div>

      {/* Sync toast */}
      <AnimatePresence>
        {synced && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute bottom-0 left-0 z-10 flex items-center gap-2.5 rounded-xl border border-border bg-foreground px-3.5 py-2.5 text-[12.5px] text-background shadow-lift"
          >
            <span className="flex size-6 items-center justify-center rounded-md bg-accent text-accent-ink">
              <Sheet className="size-3.5" />
            </span>
            <span>
              Row added to <b>AP Ledger</b>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* little file chip */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="absolute top-0 right-2 hidden items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-[11.5px] text-muted shadow-soft sm:flex"
      >
        <FileText className="size-3.5 text-primary" /> cloudworks-invoice.pdf · 1 page
      </motion.div>
    </div>
  );
}
