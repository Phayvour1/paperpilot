"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  CopyX,
  Clock3,
  FileWarning,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sigma,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ConfidencePill, StatusBadge } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Badge, Input, Kbd, Select } from "@/components/ui/primitives";
import { checkTotals } from "@/lib/checks";
import { broadcastRefresh, requestJson, useJson } from "@/lib/client/use-json";
import { SPEND_CATEGORIES } from "@/lib/extraction/schemas";
import { LOW_CONFIDENCE_THRESHOLD, numericField } from "@/lib/fields";
import { formatDate, formatMoney, formatPercent } from "@/lib/format";
import { DOC_TYPE_LABELS, type Currency, type DocumentView, type ExtractedField, type LineItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DocumentPreview } from "./document-preview";

const round2 = (n: number) => Math.round(n * 100) / 100;

export function ReviewScreen({ id }: { id: string }) {
  const { data, error, setData } = useJson<{ document: DocumentView }>(`/api/documents/${id}`, {
    refreshMs: (d) => (d && ["queued", "processing"].includes(d.document.status) ? 800 : null),
  });
  const [toast, setToast] = useState<string | null>(null);

  if (error && !data) {
    return (
      <div className="flex h-[70vh] flex-col items-center justify-center gap-3 text-center">
        <FileWarning className="size-8 text-muted" />
        <div className="text-[15px] font-semibold">Document not found</div>
        <Link href="/app" className="text-[13px] text-primary hover:underline">
          Back to documents
        </Link>
      </div>
    );
  }
  if (!data) return <ReviewSkeleton />;

  const doc = data.document;
  if (!doc.extraction) {
    return (
      <div className="flex h-[70vh] flex-col items-center justify-center gap-3 text-center">
        {doc.status === "failed" ? <FileWarning className="size-8 text-danger" /> : <Loader2 className="size-8 animate-spin text-primary" />}
        <div className="text-[15px] font-semibold">{doc.status === "failed" ? "Extraction failed" : "Extracting…"}</div>
        <p className="max-w-sm text-[13px] text-muted">{doc.status === "failed" ? doc.error : `${doc.fileName} is ${doc.stage ?? "queued"}.`}</p>
        <Link href="/app" className="text-[13px] text-primary hover:underline">
          Back to documents
        </Link>
      </div>
    );
  }

  // Re-mount the editor whenever the server copy changes so local edits start from fresh data.
  return <ReviewEditor key={`${doc.id}:${doc.updatedAt}`} doc={doc} onSaved={(d) => setData({ document: d })} toast={toast} setToast={setToast} />;
}

export function ReviewSkeleton() {
  return (
    <div className="grid h-[calc(100vh-0px)] gap-0 lg:grid-cols-2">
      <div className="skeleton m-6 rounded-md" />
      <div className="space-y-3 p-6">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="skeleton h-10 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

function FieldInput({ field, onChange, onFocus }: { field: ExtractedField; onChange: (v: string | number | null) => void; onFocus: () => void }) {
  const low = !field.edited && field.value !== null && field.confidence < LOW_CONFIDENCE_THRESHOLD;
  const missing = field.value === null;
  const display = field.value === null ? "" : String(field.value);

  return (
    <div
      onMouseEnter={onFocus}
      className={cn(
        "group rounded-md border p-3 transition-colors",
        low ? "border-warning-border bg-warning-soft/70" : "border-border bg-surface hover:border-border-strong",
      )}
      data-low-confidence={low || undefined}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={`f-${field.key}`} className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
          {low && <AlertTriangle className="size-3.5 text-warning" />}
          {field.label}
        </label>
        {field.edited ? (
          <Badge tone="primary" className="text-[10.5px]">
            <Check /> Edited
          </Badge>
        ) : missing ? (
          <span className="text-[11px] text-subtle">Not found</span>
        ) : (
          <ConfidencePill value={field.confidence} />
        )}
      </div>
      <Input
        id={`f-${field.key}`}
        value={display}
        type={field.kind === "date" ? "date" : "text"}
        inputMode={field.kind === "money" ? "decimal" : undefined}
        onFocus={onFocus}
        onChange={(e) => {
          const raw = e.target.value;
          if (field.kind === "money") {
            const n = Number(raw.replace(/[^0-9.-]/g, ""));
            onChange(raw.trim() === "" ? null : Number.isFinite(n) ? n : field.value);
          } else onChange(raw === "" ? null : raw);
        }}
        className={cn("h-8 bg-surface text-[13.5px]", field.kind === "money" && "text-right font-mono tabular", low && "border-warning-border")}
      />
      {low && (
        <p className="mt-1.5 text-[11.5px] leading-snug text-warning">
          Check this one. {field.source ? <>Read from “{field.source}”.</> : "No clear source on the page."}
        </p>
      )}
    </div>
  );
}

interface EditorProps {
  doc: DocumentView;
  onSaved: (d: DocumentView) => void;
  toast: string | null;
  setToast: (t: string | null) => void;
}

const OPEN_STATUSES = new Set(["needs_review", "ready"]);

/** The documents still waiting on someone, newest first, as the Documents table shows them. */
async function openQueue() {
  const res = await requestJson<{ documents: DocumentView[] }>("/api/documents");
  return res.documents.filter((d) => OPEN_STATUSES.has(d.status)).sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

function ReviewEditor({ doc, onSaved, toast, setToast }: EditorProps) {
  const router = useRouter();
  const extraction = doc.extraction!;
  const isStatement = extraction.docType === "bank_statement";
  const [fields, setFields] = useState<ExtractedField[]>(extraction.fields);
  const [items, setItems] = useState<LineItem[]>(extraction.lineItems);
  const [category, setCategory] = useState(extraction.category);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "approve" | "reject" | "reopen" | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  const currency = (fields.find((f) => f.key === "currency")?.value as Currency | null) ?? null;
  const dirty = useMemo(
    () => JSON.stringify(fields) !== JSON.stringify(extraction.fields) || JSON.stringify(items) !== JSON.stringify(extraction.lineItems) || category !== extraction.category,
    [fields, items, category, extraction],
  );

  // Live reconciliation against the reviewer's edits.
  const totals = useMemo(() => checkTotals({ ...extraction, fields, lineItems: items }), [extraction, fields, items]);
  const lowCount = fields.filter((f) => !f.edited && f.value !== null && f.confidence < LOW_CONFIDENCE_THRESHOLD).length;
  const duplicate = doc.checks?.duplicate;
  const locked = doc.status === "approved" || doc.status === "rejected";

  function updateField(key: string, value: string | number | null) {
    setFields((prev) => prev.map((f) => (f.key === key ? { ...f, value, edited: true, confidence: 1 } : f)));
  }

  function updateItem(id: string, patch: Partial<LineItem>) {
    setItems((prev) =>
      prev.map((li) => {
        if (li.id !== id) return li;
        const next = { ...li, ...patch, confidence: 1 };
        if (("quantity" in patch || "unitPrice" in patch) && next.quantity !== null && next.unitPrice !== null) next.amount = round2(next.quantity * next.unitPrice);
        return next;
      }),
    );
  }

  async function submit(action?: "approve" | "reject" | "reopen") {
    setBusy(action ?? "save");
    try {
      const body = {
        fields: fields.map(({ key, value }) => ({ key, value })),
        lineItems: items,
        category,
        action,
        note: action === "reject" ? note || undefined : undefined,
      };
      const res = await requestJson<{ document: DocumentView }>(`/api/documents/${doc.id}`, { method: "PATCH", body: JSON.stringify(body) });
      setToast(action === "approve" ? "Approved. Rules are running." : action === "reject" ? "Document rejected" : action === "reopen" ? "Reopened for review" : "Changes saved");
      broadcastRefresh();
      onSaved(res.document);
      if (action === "approve" || action === "reject") {
        const next = (await openQueue()).find((d) => d.id !== doc.id);
        if (next) router.push(`/app/doc/${next.id}`);
      }
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Something went wrong");
      setBusy(null);
    }
  }

  // J / K move through the review queue; A approves.
  const step = useCallback(
    async (direction: 1 | -1) => {
      const queue = await openQueue();
      const index = queue.findIndex((d) => d.id === doc.id);
      const target = index === -1 ? queue[0] : queue[index + direction];
      if (target && target.id !== doc.id) router.push(`/app/doc/${target.id}`);
    },
    [doc.id, router],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      const key = event.key.toLowerCase();
      if (key === "j") void step(1);
      else if (key === "k") void step(-1);
      else if (key === "a" && !locked && busy === null) {
        event.preventDefault();
        void submit("approve");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const lineSum = round2(items.reduce((a, li) => a + (Number.isFinite(li.amount) ? li.amount : 0), 0));

  return (
    <div className="flex min-h-screen flex-col lg:h-screen">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background/80 px-4 py-3 backdrop-blur sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/app" aria-label="Back to documents" className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border text-muted hover:bg-surface-2 hover:text-foreground">
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-[16px] font-semibold tracking-tight">{String(fields.find((f) => f.key === "vendorName")?.value ?? doc.fileName)}</h1>
              <StatusBadge status={doc.status} />
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-muted">
              <span className="truncate">{doc.fileName}</span>
              <span>·</span>
              <span>
                {DOC_TYPE_LABELS[extraction.docType]} ({formatPercent(extraction.docTypeConfidence)})
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock3 className="size-3" /> Read in {(extraction.durationMs / 1000).toFixed(1)}s
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {locked ? (
            <Button variant="outline" onClick={() => void submit("reopen")} disabled={busy !== null}>
              {busy === "reopen" ? <Loader2 className="animate-spin" /> : <RotateCcw />} Reopen
            </Button>
          ) : (
            <>
              <Button variant="danger" onClick={() => setRejecting((r) => !r)} disabled={busy !== null}>
                <X /> Reject
              </Button>
              <Button variant="success" onClick={() => void submit("approve")} disabled={busy !== null} data-testid="approve">
                {busy === "approve" ? <Loader2 className="animate-spin" /> : <CheckCircle2 />} Approve
                <Kbd className="hidden border-white/30 bg-white/15 text-white sm:inline dark:text-background">A</Kbd>
              </Button>
            </>
          )}
        </div>
      </div>

      <AnimatePresence>
        {rejecting && !locked && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-b border-border bg-danger-soft/50">
            <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 sm:px-6">
              <span className="text-[13px] font-medium text-danger">Reason for rejecting</span>
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={duplicate?.status === "possible_duplicate" ? "Duplicate of an existing invoice" : "e.g. Not our order"} className="h-8 max-w-sm flex-1" autoFocus />
              <Button size="sm" variant="danger" onClick={() => void submit("reject")} disabled={busy !== null}>
                {busy === "reject" ? <Loader2 className="animate-spin" /> : null} Confirm rejection
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* Left: original document */}
        <div className="h-[62vh] min-h-0 border-b border-border lg:h-auto lg:border-r lg:border-b-0">
          <DocumentPreview url={doc.fileUrl} mimeType={doc.mimeType} highlight={highlight} fileName={doc.fileName} />
        </div>

        {/* Right: extracted data */}
        <div className="min-h-0 overflow-y-auto" onMouseLeave={() => setHighlight(null)}>
          <div className="space-y-5 p-4 sm:p-6">
            {/* Checks */}
            <div className="flex flex-wrap gap-2">
              {totals.status === "mismatch" ? (
                <Badge tone="warning" className="px-2.5 py-1 text-[12.5px]" data-testid="totals-warning">
                  <Sigma /> Totals mismatch · off by {formatMoney(Math.abs(totals.difference ?? 0), currency)}
                </Badge>
              ) : totals.status === "ok" ? (
                <Badge tone="success" className="px-2.5 py-1 text-[12.5px]">
                  <Check /> Totals reconcile
                </Badge>
              ) : null}
              {duplicate?.status === "possible_duplicate" && (
                <Badge tone="danger" className="px-2.5 py-1 text-[12.5px]">
                  <CopyX /> Possible duplicate
                </Badge>
              )}
              {lowCount > 0 ? (
                <Badge tone="warning" className="px-2.5 py-1 text-[12.5px]">
                  <AlertTriangle /> {lowCount} field{lowCount > 1 ? "s" : ""} to verify
                </Badge>
              ) : (
                <Badge tone="success" className="px-2.5 py-1 text-[12.5px]">
                  <Check /> All fields ≥ {Math.round(LOW_CONFIDENCE_THRESHOLD * 100)}% confidence
                </Badge>
              )}
              {doc.reviewNote && <Badge tone="neutral" className="px-2.5 py-1 text-[12.5px]">Note: {doc.reviewNote}</Badge>}
            </div>

            {(totals.status === "mismatch" || duplicate?.status === "possible_duplicate" || extraction.modelNotes.length > 0) && (
              <div className="space-y-2">
                {totals.status === "mismatch" && (
                  <div className="flex gap-3 rounded-md border border-warning-border bg-warning-soft p-3.5 text-[13px] text-warning">
                    <Sigma className="mt-0.5 size-4 shrink-0" />
                    <div>
                      <div className="font-semibold">Totals don&apos;t add up</div>
                      <div className="mt-0.5 opacity-90">{totals.message}</div>
                    </div>
                  </div>
                )}
                {duplicate?.status === "possible_duplicate" && (
                  <div className="flex gap-3 rounded-md border border-danger/25 bg-danger-soft p-3.5 text-[13px] text-danger">
                    <CopyX className="mt-0.5 size-4 shrink-0" />
                    <div>
                      <div className="font-semibold">Possible duplicate</div>
                      {duplicate.matches.map((m) => (
                        <div key={m.id} className="mt-0.5 opacity-90">
                          {m.reason}:{" "}
                          <Link href={`/app/doc/${m.id}`} className="font-medium underline">
                            {m.fileName}
                          </Link>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {extraction.modelNotes.length > 0 && (
                  <div className="rounded-md border border-border bg-surface-2/60 p-3.5 text-[12.5px] text-muted">
                    <div className="mb-1 font-semibold text-foreground">Notes from reading</div>
                    <ul className="list-disc space-y-0.5 pl-4">
                      {extraction.modelNotes.map((n) => (
                        <li key={n}>{n}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Fields */}
            <section>
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-[14px] font-semibold">Extracted fields</h2>
                <span className="text-[12px] text-muted">Overall {formatPercent(doc.checks?.overallConfidence)}</span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {fields.map((f) => (
                  <FieldInput key={f.key} field={f} onChange={(v) => updateField(f.key, v)} onFocus={() => setHighlight(f.source ?? (f.value !== null ? String(f.value) : null))} />
                ))}
                <div className="rounded-md border border-border bg-surface p-3">
                  <label htmlFor="f-category" className="mb-1.5 block text-[12px] font-medium text-muted">
                    Spend category
                  </label>
                  <Select id="f-category" value={category} onChange={(e) => setCategory(e.target.value)} className="h-8 text-[13.5px]">
                    {SPEND_CATEGORIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </Select>
                </div>
              </div>
            </section>

            {/* Line items */}
            <section>
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-[14px] font-semibold">{isStatement ? "Transactions" : "Line items"}</h2>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setItems((prev) => [...prev, { id: `li_new_${prev.length + 1}_${prev.length * 7}`, description: "", date: null, quantity: isStatement ? null : 1, unitPrice: isStatement ? null : 0, amount: 0, confidence: 1 }])
                  }
                >
                  <Plus /> Add {isStatement ? "transaction" : "line"}
                </Button>
              </div>
              <div className="overflow-x-auto rounded-md border border-border bg-surface">
                <table className="w-full min-w-[520px] text-[13px]">
                  <thead>
                    <tr className="border-b border-border text-left text-[11.5px] text-muted">
                      {isStatement && <th className="py-2 pl-3 font-medium">Date</th>}
                      <th className={cn("py-2 font-medium", !isStatement && "pl-3")}>Description</th>
                      {!isStatement && <th className="w-16 px-2 text-right font-medium">Qty</th>}
                      {!isStatement && <th className="w-28 px-2 text-right font-medium">Unit price</th>}
                      <th className="w-32 px-2 text-right font-medium">Amount</th>
                      <th className="w-9" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {items.map((li) => (
                      <tr key={li.id} onMouseEnter={() => setHighlight(li.description)} className={cn(li.confidence < LOW_CONFIDENCE_THRESHOLD && "bg-warning-soft/60")}>
                        {isStatement && (
                          <td className="py-1 pl-2">
                            <input type="date" value={li.date ?? ""} onChange={(e) => updateItem(li.id, { date: e.target.value })} className="h-8 w-[130px] rounded-md bg-transparent px-1 text-[12.5px] focus:bg-surface-2 focus:outline-none" aria-label="Date" />
                          </td>
                        )}
                        <td className={cn("py-1", !isStatement && "pl-2")}>
                          <input value={li.description} onChange={(e) => updateItem(li.id, { description: e.target.value })} className="h-8 w-full rounded-md bg-transparent px-1.5 focus:bg-surface-2 focus:outline-none" aria-label="Description" />
                        </td>
                        {!isStatement && (
                          <td className="px-1">
                            <NumberCell value={li.quantity} onChange={(v) => updateItem(li.id, { quantity: v })} label="Quantity" />
                          </td>
                        )}
                        {!isStatement && (
                          <td className="px-1">
                            <NumberCell value={li.unitPrice} onChange={(v) => updateItem(li.id, { unitPrice: v })} label="Unit price" />
                          </td>
                        )}
                        <td className="px-1">
                          <NumberCell value={li.amount} onChange={(v) => updateItem(li.id, { amount: v ?? 0 })} label="Amount" strong />
                        </td>
                        <td className="pr-1.5">
                          <button aria-label="Remove line" onClick={() => setItems((prev) => prev.filter((x) => x.id !== li.id))} className="rounded-md p-1.5 text-subtle hover:bg-danger-soft hover:text-danger">
                            <Trash2 className="size-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Reconciliation */}
            <section className={cn("rounded-md border p-4", totals.status === "mismatch" ? "border-warning-border bg-warning-soft/50" : "border-border bg-surface")}>
              <h2 className="mb-3 flex items-center gap-2 text-[14px] font-semibold">
                <Sigma className="size-4" /> Totals check
              </h2>
              <dl className="space-y-1.5 text-[13px] tabular">
                {isStatement ? (
                  <>
                    <Row label="Opening balance" value={formatMoney(numericField(fields, "openingBalance"), currency)} />
                    <Row label={`+ ${items.length} transactions`} value={formatMoney(lineSum, currency)} />
                    <Row label="Expected closing" value={formatMoney(totals.expected, currency)} />
                    <Row label="Closing balance (document)" value={formatMoney(numericField(fields, "closingBalance"), currency)} strong />
                  </>
                ) : (
                  <>
                    <Row label={`Sum of ${items.length} line items`} value={formatMoney(lineSum, currency)} />
                    <Row label="Subtotal (document)" value={formatMoney(numericField(fields, "subtotal"), currency)} warn={totals.status === "mismatch"} />
                    <Row label="Tax" value={formatMoney(numericField(fields, "tax"), currency)} />
                    <Row label="Total (document)" value={formatMoney(numericField(fields, "total"), currency)} strong />
                  </>
                )}
              </dl>
              <p className={cn("mt-3 text-[12.5px]", totals.status === "mismatch" ? "text-warning" : "text-muted")}>{totals.message}</p>
            </section>

            <p className="pb-20 text-[11.5px] text-subtle">
              Uploaded {formatDate(doc.uploadedAt.slice(0, 10))}
              {doc.reviewedAt ? ` · reviewed ${formatDate(doc.reviewedAt.slice(0, 10))}` : ""} · {extraction.summary}
            </p>
          </div>

          {/* Save bar */}
          <AnimatePresence>
            {(dirty || toast) && (
              <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} className="sticky bottom-4 z-10 mx-4 sm:mx-6">
                <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-foreground px-4 py-2.5 text-background">
                  <span className="text-[13px]">{dirty ? "You have unsaved changes" : toast}</span>
                  {dirty ? (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-background/70 hover:bg-background/10 hover:text-background"
                        onClick={() => {
                          setFields(extraction.fields);
                          setItems(extraction.lineItems);
                          setCategory(extraction.category);
                        }}
                      >
                        Discard
                      </Button>
                      <Button size="sm" variant="primary" onClick={() => void submit()} disabled={busy !== null}>
                        {busy === "save" ? <Loader2 className="animate-spin" /> : <Save />} Save
                      </Button>
                    </div>
                  ) : (
                    <button aria-label="Dismiss" onClick={() => setToast(null)} className="text-background/70 hover:text-background">
                      <X className="size-4" />
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, strong, warn }: { label: string; value: string; strong?: boolean; warn?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-4", strong && "border-t border-border pt-1.5 font-semibold", warn && "font-semibold text-warning")}>
      <dt className={cn(!strong && !warn && "text-muted")}>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function NumberCell({ value, onChange, label, strong }: { value: number | null; onChange: (v: number | null) => void; label: string; strong?: boolean }) {
  const [text, setText] = useState(value === null ? "" : String(value));
  const [focused, setFocused] = useState(false);
  const shown = focused ? text : value === null ? "" : value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return (
    <input
      aria-label={label}
      inputMode="decimal"
      value={shown}
      onFocus={() => {
        setText(value === null ? "" : String(value));
        setFocused(true);
      }}
      onBlur={() => setFocused(false)}
      onChange={(e) => {
        setText(e.target.value);
        const n = Number(e.target.value.replace(/[^0-9.-]/g, ""));
        onChange(e.target.value.trim() === "" ? null : Number.isFinite(n) ? n : value);
      }}
      className={cn("h-8 w-full rounded-md bg-transparent px-1.5 text-right font-mono text-[12.5px] focus:bg-surface-2 focus:outline-none", strong && "font-semibold")}
    />
  );
}
