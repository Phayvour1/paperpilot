"use client";

import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { useJson } from "@/lib/client/use-json";
import type { AppStatus, DocumentView } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PageHeader } from "./bits";
import { DocumentsTable } from "./documents-table";
import { ProcessingQueue } from "./processing-queue";
import { UploadPanel } from "./upload-panel";

interface DocumentsResponse {
  documents: DocumentView[];
  status: AppStatus;
}

const inFlight = (d: DocumentView) => d.status === "queued" || d.status === "processing";

function Stat({ label, value, dot }: { label: string; value: number | string; dot: string }) {
  return (
    <div className="bg-surface px-4 py-3">
      <div className="flex items-center gap-1.5 text-[12.5px] text-muted">
        <span className={cn("size-1.5 rounded-full", dot)} />
        {label}
      </div>
      <div className="num mt-1 text-[22px] leading-none font-medium tracking-[-0.03em]">{value}</div>
    </div>
  );
}

function FirstRun() {
  const steps = [
    ["Upload last month's paperwork", "Invoices, receipts, statements or POs. PDFs and phone photos both work."],
    ["Review what needs a look", "Anything with a maths error, a duplicate or a doubtful field waits for you."],
    ["Approve and export", "Download CSV or Excel, or switch on rules to send approved rows to Slack or a webhook."],
  ];
  return (
    <div className="rounded-lg border border-border bg-surface p-6 sm:p-8">
      <p className="text-[17px] font-semibold tracking-[-0.02em]">Your workspace is ready</p>
      <p className="mt-1 text-[13.5px] text-muted">Nothing has been uploaded yet. Here&apos;s how a month usually goes.</p>
      <ol className="mt-6 grid gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-3">
        {steps.map(([title, body], index) => (
          <li key={title} className="bg-surface p-4">
            <span className="num text-[12px] text-subtle">0{index + 1}</span>
            <p className="mt-2 text-[14px] font-medium">{title}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">{body}</p>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-[12.5px] text-muted">No files to hand? Use “Add 8 sample documents” above to see the checks in action.</p>
    </div>
  );
}

export function DocumentsWorkspace() {
  const { data } = useJson<DocumentsResponse>("/api/documents", {
    refreshMs: (d) => (d?.documents.some(inFlight) ? 800 : 15000),
  });
  const [sessionIds, setSessionIds] = useState<string[]>([]);

  const docs = useMemo(() => data?.documents ?? [], [data]);
  const queue = useMemo(() => docs.filter((d) => inFlight(d) || sessionIds.includes(d.id)), [docs, sessionIds]);
  const kpis = useMemo(
    () => ({
      inFlight: docs.filter(inFlight).length,
      review: docs.filter((d) => d.status === "needs_review").length,
      ready: docs.filter((d) => d.status === "ready").length,
      approved: docs.filter((d) => d.status === "approved").length,
    }),
    [docs],
  );

  return (
    <>
      <PageHeader
        title="Documents"
        actions={
          <>
            <a href="/api/export?format=csv&scope=approved" download className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Download /> CSV
            </a>
            <a href="/api/export?format=xlsx&scope=approved" download className={buttonVariants({ variant: "ink", size: "sm" })}>
              <Download /> Export approved
            </a>
          </>
        }
      />
      <div className="mx-auto max-w-[1400px] space-y-4 px-4 py-5 sm:px-8 sm:py-6">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
          <Stat label="Being read" value={data ? kpis.inFlight : "–"} dot="bg-primary" />
          <Stat label="Needs review" value={data ? kpis.review : "–"} dot="bg-warning" />
          <Stat label="Ready to approve" value={data ? kpis.ready : "–"} dot="bg-foreground" />
          <Stat label="Approved" value={data ? kpis.approved : "–"} dot="bg-success" />
        </div>

        <UploadPanel status={data?.status} onCreated={(ids) => setSessionIds((prev) => [...ids, ...prev])} />
        {queue.length > 0 && <ProcessingQueue docs={queue} />}

        {!data ? (
          <div className="space-y-2 rounded-lg border border-border bg-surface p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton h-9 rounded-md" />
            ))}
          </div>
        ) : docs.length === 0 ? (
          <FirstRun />
        ) : (
          <DocumentsTable docs={docs} />
        )}
      </div>
    </>
  );
}
