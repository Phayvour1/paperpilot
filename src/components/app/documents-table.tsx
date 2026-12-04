"use client";

import { ChevronRight, FileImage, FileSearch, FileText, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Input, Select } from "@/components/ui/primitives";
import { formatDate, formatMoney } from "@/lib/format";
import { DOC_TYPE_LABELS, type DocType, type DocumentStatus, type DocumentView } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ConfidencePill, EmptyState, FlagChips, StatusBadge } from "./bits";

type StatusFilter = "all" | "needs_review" | "ready" | "approved" | "rejected" | "failed";
type Sort = "newest" | "oldest" | "total_desc" | "confidence_asc";

const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "needs_review", label: "Needs review" },
  { key: "ready", label: "Ready" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "failed", label: "Failed" },
];

function matchesStatus(status: DocumentStatus, filter: StatusFilter) {
  if (filter === "all") return true;
  return status === filter;
}

function FileIcon({ doc }: { doc: DocumentView }) {
  const Icon = doc.mimeType === "application/pdf" ? FileText : FileImage;
  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface-2/60 text-subtle">
      <Icon className="size-3.5" />
    </span>
  );
}

export function DocumentsTable({ docs }: { docs: DocumentView[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [type, setType] = useState<DocType | "all">("all");
  const [currency, setCurrency] = useState("all");
  const [sort, setSort] = useState<Sort>("newest");

  const settled = useMemo(() => docs.filter((d) => d.status !== "queued" && d.status !== "processing"), [docs]);
  const currencies = useMemo(() => [...new Set(settled.map((d) => d.summary.currency).filter(Boolean))] as string[], [settled]);

  const counts = useMemo(() => {
    const c: Record<StatusFilter, number> = { all: settled.length, needs_review: 0, ready: 0, approved: 0, rejected: 0, failed: 0 };
    settled.forEach((d) => {
      if (d.status in c) c[d.status as StatusFilter]++;
    });
    return c;
  }, [settled]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = settled.filter((d) => {
      if (!matchesStatus(d.status, status)) return false;
      if (type !== "all" && d.summary.docType !== type) return false;
      if (currency !== "all" && d.summary.currency !== currency) return false;
      if (!q) return true;
      return [d.fileName, d.summary.vendor, d.summary.documentNumber, d.summary.category].some((v) => v?.toLowerCase().includes(q));
    });
    const sorted = [...filtered];
    if (sort === "oldest") sorted.sort((a, b) => a.uploadedAt.localeCompare(b.uploadedAt));
    if (sort === "newest") sorted.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
    if (sort === "total_desc") sorted.sort((a, b) => (b.summary.total ?? 0) - (a.summary.total ?? 0));
    if (sort === "confidence_asc") sorted.sort((a, b) => (a.checks?.overallConfidence ?? 1) - (b.checks?.overallConfidence ?? 1));
    return sorted;
  }, [settled, query, status, type, currency, sort]);

  return (
    <div id="documents" className="scroll-mt-28 rounded-lg border border-border bg-surface lg:scroll-mt-6">
      {/* Filters */}
      <div className="flex flex-col gap-3 border-b border-border px-3 pt-1 pb-3 sm:px-4">
        <div className="-mx-1 flex gap-4 overflow-x-auto border-b border-border px-1" role="tablist" aria-label="Filter by status">
          {STATUS_TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={status === t.key}
              onClick={() => setStatus(t.key)}
              className={cn(
                "-mb-px flex shrink-0 items-center gap-1.5 border-b-2 py-2.5 text-[13px] font-medium transition-colors",
                status === t.key ? "border-foreground text-foreground" : "border-transparent text-muted hover:text-foreground",
              )}
            >
              {t.label}
              <span className="num text-[11.5px] text-subtle">{counts[t.key]}</span>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <div className="relative col-span-2 sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search vendor, number, file" className="h-8 pl-9 text-[13px]" aria-label="Search documents" />
          </div>
          <Select value={type} onChange={(e) => setType(e.target.value as DocType | "all")} aria-label="Document type" className="h-8 text-[13px] sm:w-40">
            <option value="all">All types</option>
            {Object.entries(DOC_TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <Select value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label="Currency" className="h-8 text-[13px] sm:w-36">
            <option value="all">All currencies</option>
            {currencies.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort" className="col-span-2 h-8 text-[13px] sm:ml-auto sm:w-44">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="total_desc">Largest total</option>
            <option value="confidence_asc">Lowest confidence</option>
          </Select>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={FileSearch} title="No documents match">
          Try clearing the search or switching the status filter.
        </EmptyState>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-border bg-surface-2/50 text-left text-[11.5px] text-muted">
                  <th className="py-2 pr-3 pl-4 font-medium">Vendor</th>
                  <th className="px-3 font-medium">Type</th>
                  <th className="px-3 font-medium">Date</th>
                  <th className="px-3 text-right font-medium">Total</th>
                  <th className="px-3 font-medium">Status</th>
                  <th className="px-3 font-medium">Confidence</th>
                  <th className="px-3 font-medium">Flags</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {rows.map((d) => (
                  <tr key={d.id} onClick={() => router.push(`/app/doc/${d.id}`)} className="group cursor-pointer transition-colors hover:bg-surface-2/60">
                    <td className="py-2 pr-3 pl-4">
                      <div className="flex items-center gap-2.5">
                        <FileIcon doc={d} />
                        <div className="min-w-0">
                          <Link href={`/app/doc/${d.id}`} className="block truncate font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
                            {d.summary.vendor ?? d.fileName}
                          </Link>
                          <div className="num max-w-[260px] truncate text-[11.5px] text-subtle">{d.summary.documentNumber ?? d.fileName}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 whitespace-nowrap text-muted">{d.summary.docType ? DOC_TYPE_LABELS[d.summary.docType] : "–"}</td>
                    <td className="num px-3 text-[12.5px] whitespace-nowrap text-muted">{formatDate(d.summary.issueDate)}</td>
                    <td className="num px-3 text-right font-medium whitespace-nowrap">
                      {formatMoney(d.summary.total, d.summary.currency)}
                      <span className="ml-1.5 text-[11px] font-normal text-subtle">{d.summary.currency}</span>
                    </td>
                    <td className="px-3">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="px-3">
                      <ConfidencePill value={d.checks?.overallConfidence} />
                    </td>
                    <td className="px-3">
                      <FlagChips checks={d.checks} compact />
                    </td>
                    <td className="pr-4">
                      <ChevronRight className="size-4 text-subtle transition-transform group-hover:translate-x-0.5" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="divide-y divide-border md:hidden">
            {rows.map((d) => (
              <li key={d.id}>
                <Link href={`/app/doc/${d.id}`} className="flex gap-3 px-4 py-3.5 active:bg-surface-2">
                  <FileIcon doc={d} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-[14px] font-medium">{d.summary.vendor ?? d.fileName}</div>
                        <div className="truncate text-[12px] text-subtle">
                          {d.summary.docType ? DOC_TYPE_LABELS[d.summary.docType] : "–"} · {formatDate(d.summary.issueDate)}
                        </div>
                      </div>
                      <div className="num shrink-0 text-right text-[13.5px] font-medium">{formatMoney(d.summary.total, d.summary.currency)}</div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={d.status} />
                      <ConfidencePill value={d.checks?.overallConfidence} />
                      <FlagChips checks={d.checks} compact />
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="border-t border-border px-4 py-2 text-[12px] text-subtle">
        Showing {rows.length} of {settled.length} documents
      </div>
    </div>
  );
}
