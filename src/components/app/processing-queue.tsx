"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, FileImage, FileText, Inbox, RotateCw } from "lucide-react";
import Link from "next/link";
import { broadcastRefresh, requestJson } from "@/lib/client/use-json";
import { formatMoney } from "@/lib/format";
import type { DocumentView, ProcessingStage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EmptyState, FlagChips, StatusBadge } from "./bits";

const STAGES: { key: ProcessingStage; label: string; progress: number }[] = [
  { key: "uploading", label: "Queued", progress: 8 },
  { key: "classifying", label: "Classifying", progress: 32 },
  { key: "extracting", label: "Extracting fields", progress: 66 },
  { key: "validating", label: "Validating", progress: 90 },
];

function progressOf(doc: DocumentView) {
  if (doc.status === "queued") return 6;
  if (doc.status === "processing") return STAGES.find((s) => s.key === doc.stage)?.progress ?? 20;
  return 100;
}

function stageLabel(doc: DocumentView) {
  if (doc.status === "queued") return "Waiting in queue";
  if (doc.status === "processing") return STAGES.find((s) => s.key === doc.stage)?.label ?? "Processing";
  if (doc.status === "failed") return doc.error ?? "Failed";
  return `${doc.summary.vendor ?? "Extracted"} · ${formatMoney(doc.summary.total, doc.summary.currency)}`;
}

export function ProcessingQueue({ docs }: { docs: DocumentView[] }) {
  const active = docs.filter((d) => d.status === "queued" || d.status === "processing").length;

  async function retry(id: string) {
    await requestJson(`/api/documents/${id}/retry`, { method: "POST" });
    broadcastRefresh();
  }

  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-surface shadow-soft">
      <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
        <div>
          <div className="text-[15px] font-semibold tracking-tight">Processing queue</div>
          <div className="text-[12.5px] text-muted">{active ? `${active} document${active > 1 ? "s" : ""} in flight` : docs.length ? "All caught up" : "Nothing uploaded this session"}</div>
        </div>
        {active > 0 && (
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
          </span>
        )}
      </div>
      {docs.length === 0 ? (
        <EmptyState icon={Inbox} title="Your queue is empty">
          Drop files on the left or process the sample set to watch extraction happen live.
        </EmptyState>
      ) : (
        <ul className="max-h-[340px] flex-1 divide-y divide-border overflow-y-auto">
          <AnimatePresence initial={false}>
            {docs.map((doc) => {
              const done = !["queued", "processing"].includes(doc.status);
              const Icon = doc.mimeType === "application/pdf" ? FileText : FileImage;
              return (
                <motion.li key={doc.id} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", done ? "bg-surface-2 text-muted" : "bg-primary-soft text-primary")}>
                      {done && doc.status !== "failed" ? <Check className="size-4 text-success" /> : <Icon className="size-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[13.5px] font-medium">{doc.fileName}</span>
                        <StatusBadge status={doc.status} />
                      </div>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-2">
                        <motion.div
                          className={cn("h-full rounded-full", doc.status === "failed" ? "bg-danger" : done ? "bg-success" : "bg-primary")}
                          initial={false}
                          animate={{ width: `${progressOf(doc)}%` }}
                          transition={{ duration: 0.6, ease: "easeOut" }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-2 text-[12px]">
                        <span className={cn("truncate", doc.status === "failed" ? "text-danger" : "text-muted")}>{stageLabel(doc)}</span>
                        {done && doc.status !== "failed" && (
                          <span className="flex shrink-0 items-center gap-2">
                            <FlagChips checks={doc.checks} compact />
                            <Link href={`/app/doc/${doc.id}`} className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline">
                              Review <ArrowRight className="size-3" />
                            </Link>
                          </span>
                        )}
                        {doc.status === "failed" && (
                          <button onClick={() => void retry(doc.id)} className="inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:underline">
                            <RotateCw className="size-3" /> Retry
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
