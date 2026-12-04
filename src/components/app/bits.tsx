import { AlertTriangle, CheckCircle2, CircleDashed, Clock3, CopyX, Loader2, Sigma, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/primitives";
import { LOW_CONFIDENCE_THRESHOLD } from "@/lib/fields";
import type { DocumentChecks, DocumentStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, actions, children }: { title: string; description?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <div className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <h1 className="text-[19px] font-semibold tracking-[-0.025em]">{title}</h1>
          {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

const STATUS: Record<DocumentStatus, { label: string; tone: "neutral" | "primary" | "success" | "warning" | "danger"; icon: typeof Clock3 }> = {
  queued: { label: "Queued", tone: "neutral", icon: Clock3 },
  processing: { label: "Processing", tone: "primary", icon: Loader2 },
  ready: { label: "Ready", tone: "primary", icon: CircleDashed },
  needs_review: { label: "Needs review", tone: "warning", icon: AlertTriangle },
  approved: { label: "Approved", tone: "success", icon: CheckCircle2 },
  rejected: { label: "Rejected", tone: "danger", icon: XCircle },
  failed: { label: "Failed", tone: "danger", icon: XCircle },
};

export const STATUS_LABELS = Object.fromEntries(Object.entries(STATUS).map(([k, v]) => [k, v.label])) as Record<DocumentStatus, string>;

export function StatusBadge({ status }: { status: DocumentStatus }) {
  const s = STATUS[status];
  return (
    <Badge tone={s.tone}>
      <s.icon className={cn(status === "processing" && "animate-spin")} />
      {s.label}
    </Badge>
  );
}

export function ConfidencePill({ value, className }: { value: number | null | undefined; className?: string }) {
  if (value === null || value === undefined) return <span className="text-subtle">–</span>;
  const low = value < LOW_CONFIDENCE_THRESHOLD;
  const mid = !low && value < 0.92;
  return (
    <span className={cn("num inline-flex items-center gap-1.5 text-[12px]", low ? "font-medium text-warning" : mid ? "text-muted" : "text-muted", className)} title={`Confidence ${Math.round(value * 100)}%`}>
      <span className={cn("size-1.5 rounded-full", low ? "bg-warning" : mid ? "bg-primary" : "bg-success")} />
      {Math.round(value * 100)}%
    </span>
  );
}

export function FlagChips({ checks, compact }: { checks: DocumentChecks | null; compact?: boolean }) {
  if (!checks) return null;
  const chips: ReactNode[] = [];
  if (checks.totals.status === "mismatch")
    chips.push(
      <Badge key="t" tone="warning">
        <Sigma /> {compact ? "Totals" : "Totals mismatch"}
      </Badge>,
    );
  if (checks.duplicate.status === "possible_duplicate")
    chips.push(
      <Badge key="d" tone="danger">
        <CopyX /> {compact ? "Duplicate" : "Possible duplicate"}
      </Badge>,
    );
  if (checks.lowConfidenceFields.length)
    chips.push(
      <Badge key="c" tone="warning">
        <AlertTriangle /> {checks.lowConfidenceFields.length} to check
      </Badge>,
    );
  if (!chips.length) return <span className="text-[12px] text-subtle">–</span>;
  return <div className="flex flex-wrap gap-1">{chips}</div>;
}

export function EmptyState({ icon: Icon, title, children }: { icon: typeof Clock3; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="flex size-10 items-center justify-center rounded-md border border-border bg-surface-2 text-muted">
        <Icon className="size-5" />
      </span>
      <div className="mt-3 text-[15px] font-semibold">{title}</div>
      {children && <div className="mt-1 max-w-sm text-[13.5px] text-muted">{children}</div>}
    </div>
  );
}
