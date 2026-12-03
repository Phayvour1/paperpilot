"use client";

import { AlertTriangle, CheckCircle2, Download, Loader2, ScanLine } from "lucide-react";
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

function Kpi({ label, value, icon: Icon, tone }: { label: string; value: number | string; icon: typeof ScanLine; tone: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3.5 shadow-soft">
      <span className={cn("flex size-9 items-center justify-center rounded-xl", tone)}>
        <Icon className="size-4" />
      </span>
      <div>
        <div className="text-[22px] leading-none font-semibold tracking-tight tabular">{value}</div>
        <div className="mt-1 text-[12.5px] text-muted">{label}</div>
      </div>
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
        description="Upload, extract and review business documents."
        actions={
          <>
            <a href="/api/export?format=csv&scope=approved" download className={buttonVariants({ variant: "outline", size: "md" })}>
              <Download /> CSV
            </a>
            <a href="/api/export?format=xlsx&scope=approved" download className={buttonVariants({ variant: "ink", size: "md" })}>
              <Download /> Export approved (.xlsx)
            </a>
          </>
        }
      />
      <div className="mx-auto max-w-[1400px] space-y-5 px-4 py-5 sm:px-8 sm:py-7">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi label="Processing" value={data ? kpis.inFlight : "–"} icon={kpis.inFlight ? Loader2 : ScanLine} tone="bg-primary-soft text-primary" />
          <Kpi label="Needs review" value={data ? kpis.review : "–"} icon={AlertTriangle} tone="bg-warning-soft text-warning" />
          <Kpi label="Ready to approve" value={data ? kpis.ready : "–"} icon={CheckCircle2} tone="bg-surface-2 text-foreground" />
          <Kpi label="Approved" value={data ? kpis.approved : "–"} icon={CheckCircle2} tone="bg-success-soft text-success" />
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          <UploadPanel status={data?.status} onCreated={(ids) => setSessionIds((prev) => [...ids, ...prev])} />
          <ProcessingQueue docs={queue} />
        </div>

        {data ? (
          <DocumentsTable docs={docs} />
        ) : (
          <div className="space-y-2 rounded-2xl border border-border bg-surface p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton h-10 rounded-lg" />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
