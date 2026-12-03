"use client";

import { Table2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/app/bits";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";
import { useJson } from "@/lib/client/use-json";
import { SPEND_CATEGORIES } from "@/lib/extraction/schemas";
import { formatMoney, formatMonth, formatPercent } from "@/lib/format";
import { convert } from "@/lib/fx";
import type { Currency, DocumentView } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Fixed category → series slot, so a category keeps its colour across every chart and filter. */
const CATEGORY_SLOTS = SPEND_CATEGORIES.filter((c) => c !== "Banking" && c !== "Other");
function categoryColor(category: string) {
  const i = CATEGORY_SLOTS.indexOf(category as (typeof CATEGORY_SLOTS)[number]);
  return i === -1 ? "var(--subtle)" : `var(--series-${i + 1})`;
}

const BASES: Currency[] = ["USD", "NGN", "GBP"];

function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-[13px]" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn("rounded-md px-3 py-1 font-medium transition-colors", value === o.value ? "bg-foreground text-background" : "text-muted hover:text-foreground")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

interface TooltipProps {
  active?: boolean;
  payload?: readonly { dataKey?: unknown; name?: unknown; value?: unknown; color?: string; payload?: unknown }[];
  label?: unknown;
  currency: Currency;
  formatLabel?: (l: string) => string;
}

function ChartTooltip({ active, payload, label, currency, formatLabel }: TooltipProps) {
  if (!active || !payload?.length) return null;
  const rows = payload.filter((p) => Number(p.value) > 0);
  const total = rows.reduce((a, p) => a + Number(p.value), 0);
  return (
    <div className="min-w-[200px] rounded-xl border border-border bg-surface px-3 py-2.5 text-[12.5px] shadow-lift">
      <div className="mb-1.5 font-semibold">{formatLabel ? formatLabel(String(label)) : String(label)}</div>
      {rows.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-muted">
            <span className="size-2 rounded-sm" style={{ background: p.color ?? (p.payload as { color?: string })?.color }} />
            {String(p.name)}
          </span>
          <span className="font-mono tabular">{formatMoney(Number(p.value), currency, { compact: true })}</span>
        </div>
      ))}
      {rows.length > 1 && (
        <div className="mt-1 flex justify-between border-t border-border pt-1 font-semibold">
          <span>Total</span>
          <span className="font-mono tabular">{formatMoney(total, currency, { compact: true })}</span>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Card className="px-5 py-4">
      <div className="text-[12.5px] text-muted">{label}</div>
      <div className="mt-1.5 text-[28px] leading-none font-semibold tracking-[-0.03em] tabular">{value}</div>
      <div className="mt-2 text-[12px] text-subtle">{sub}</div>
    </Card>
  );
}

export function InsightsWorkspace() {
  const { data } = useJson<{ documents: DocumentView[] }>("/api/documents");
  const [base, setBase] = useState<Currency>("USD");
  const [scope, setScope] = useState<"approved" | "all">("all");
  const [showTable, setShowTable] = useState(false);

  const model = useMemo(() => {
    const docs = data?.documents ?? [];
    const extracted = docs.filter((d) => d.extraction);
    const spendDocs = extracted.filter(
      (d) =>
        (d.summary.docType === "invoice" || d.summary.docType === "receipt") &&
        d.status !== "rejected" &&
        (scope === "all" || d.status === "approved") &&
        d.summary.total !== null &&
        d.summary.currency &&
        d.summary.issueDate,
    );
    const amount = (d: DocumentView) => convert(d.summary.total!, d.summary.currency as Currency, base);

    const months = [...new Set(spendDocs.map((d) => d.summary.issueDate!.slice(0, 7)))].sort();
    const categories = CATEGORY_SLOTS.filter((c) => spendDocs.some((d) => d.summary.category === c));
    const byMonth = months.map((m) => {
      const row: Record<string, number | string> = { month: m };
      for (const c of categories) row[c] = 0;
      for (const d of spendDocs.filter((x) => x.summary.issueDate!.startsWith(m))) {
        const c = d.summary.category ?? "Other";
        row[c] = Number(row[c] ?? 0) + amount(d);
      }
      return row;
    });

    const vendorMap = new Map<string, number>();
    const categoryMap = new Map<string, number>();
    for (const d of spendDocs) {
      vendorMap.set(d.summary.vendor ?? "Unknown", (vendorMap.get(d.summary.vendor ?? "Unknown") ?? 0) + amount(d));
      categoryMap.set(d.summary.category ?? "Other", (categoryMap.get(d.summary.category ?? "Other") ?? 0) + amount(d));
    }
    const vendors = [...vendorMap].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8);
    const byCategory = [...categoryMap].map(([name, value]) => ({ name, value, color: categoryColor(name) })).sort((a, b) => b.value - a.value);

    const total = spendDocs.reduce((a, d) => a + amount(d), 0);
    const flagged = extracted.filter((d) => d.checks && (d.checks.totals.status === "mismatch" || d.checks.duplicate.status === "possible_duplicate" || d.checks.lowConfidenceFields.length > 0)).length;
    const confidences = extracted.map((d) => d.checks?.overallConfidence).filter((c): c is number => typeof c === "number");
    const avgConfidence = confidences.length ? confidences.reduce((a, c) => a + c, 0) / confidences.length : null;
    const currencies = new Set(spendDocs.map((d) => d.summary.currency));

    return { spendDocs, months, categories, byMonth, vendors, byCategory, total, flagged, extracted, avgConfidence, currencies };
  }, [data, base, scope]);

  const compact = (v: number) => formatMoney(v, base, { compact: true });

  return (
    <>
      <PageHeader
        title="Insights"
        description="Spend analytics built from extracted invoices and receipts."
        actions={
          <>
            <Segmented label="Scope" value={scope} onChange={setScope} options={[{ value: "all", label: "All extracted" }, { value: "approved", label: "Approved" }]} />
            <Segmented label="Base currency" value={base} onChange={setBase} options={BASES.map((b) => ({ value: b, label: b }))} />
          </>
        }
      />
      <div className="mx-auto max-w-[1400px] space-y-5 px-4 py-5 sm:px-8 sm:py-7">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Total spend" value={data ? compact(model.total) : "–"} sub={`${model.spendDocs.length} invoices & receipts · ${model.currencies.size} currencies`} />
          <Stat label="Average document" value={data && model.spendDocs.length ? compact(model.total / model.spendDocs.length) : "–"} sub={`Converted to ${base} at fixed demo rates`} />
          <Stat label="Documents processed" value={data ? String(model.extracted.length) : "–"} sub={`Avg. confidence ${formatPercent(model.avgConfidence)}`} />
          <Stat label="Flagged before approval" value={data ? String(model.flagged) : "–"} sub="Totals, duplicates or low confidence" />
        </div>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Spend by month</CardTitle>
              <CardDescription>Stacked by category · {base}</CardDescription>
            </div>
            <button onClick={() => setShowTable((s) => !s)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-[12.5px] text-muted hover:text-foreground" aria-pressed={showTable}>
              <Table2 className="size-3.5" /> {showTable ? "Show chart" : "Show table"}
            </button>
          </CardHeader>
          <div className="p-5">
            {showTable ? (
              <div className="overflow-x-auto">
                <table className="w-full text-[13px] tabular">
                  <thead>
                    <tr className="border-b border-border text-left text-[11.5px] text-subtle uppercase">
                      <th className="py-2 font-medium">Month</th>
                      {model.categories.map((c) => (
                        <th key={c} className="px-2 text-right font-medium">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {model.byMonth.map((row) => (
                      <tr key={String(row.month)}>
                        <td className="py-2 font-medium">{formatMonth(String(row.month))}</td>
                        {model.categories.map((c) => (
                          <td key={c} className="px-2 text-right font-mono">
                            {Number(row[c]) ? compact(Number(row[c])) : "—"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <>
                <div className="h-[300px]" data-testid="chart-month">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={model.byMonth} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="28%">
                      <CartesianGrid vertical={false} stroke="var(--border)" />
                      <XAxis dataKey="month" tickFormatter={(m: string) => formatMonth(m)} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }} />
                      <YAxis tickFormatter={compact} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }} width={64} />
                      <Tooltip cursor={{ fill: "var(--surface-2)" }} content={(p) => <ChartTooltip active={p.active} payload={p.payload} label={p.label} currency={base} formatLabel={formatMonth} />} />
                      {model.categories.map((c, i) => (
                        <Bar
                          key={c}
                          dataKey={c}
                          name={c}
                          stackId="spend"
                          fill={categoryColor(c)}
                          stroke="var(--surface)"
                          strokeWidth={1}
                          radius={i === model.categories.length - 1 ? [4, 4, 0, 0] : 0}
                          maxBarSize={56}
                        />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5" aria-label="Legend">
                  {model.categories.map((c) => (
                    <span key={c} className="flex items-center gap-1.5 text-[12px] text-muted">
                      <span className="size-2.5 rounded-sm" style={{ background: categoryColor(c) }} />
                      {c}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Top vendors</CardTitle>
                <CardDescription>Total spend · {base}</CardDescription>
              </div>
            </CardHeader>
            <div className="h-[320px] p-5" data-testid="chart-vendors">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={model.vendors} layout="vertical" margin={{ top: 0, right: 56, left: 0, bottom: 0 }} barCategoryGap="22%">
                  <CartesianGrid horizontal={false} stroke="var(--border)" />
                  <XAxis type="number" tickFormatter={compact} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" width={172} tickLine={false} axisLine={false} tick={{ fill: "var(--foreground)", fontSize: 12 }} />
                  <Tooltip cursor={{ fill: "var(--surface-2)" }} content={(p) => <ChartTooltip active={p.active} payload={p.payload} label={p.label} currency={base} />} />
                  <Bar dataKey="value" name="Spend" fill="var(--primary)" radius={[0, 4, 4, 0]} label={{ position: "right", formatter: (v: unknown) => compact(Number(v)), fill: "var(--muted)", fontSize: 11 }} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Spend by category</CardTitle>
                <CardDescription>Share of total · {base}</CardDescription>
              </div>
            </CardHeader>
            <div className="h-[320px] p-5" data-testid="chart-categories">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={model.byCategory} layout="vertical" margin={{ top: 0, right: 56, left: 0, bottom: 0 }} barCategoryGap="22%">
                  <CartesianGrid horizontal={false} stroke="var(--border)" />
                  <XAxis type="number" tickFormatter={compact} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" width={172} tickLine={false} axisLine={false} tick={{ fill: "var(--foreground)", fontSize: 12 }} />
                  <Tooltip cursor={{ fill: "var(--surface-2)" }} content={(p) => <ChartTooltip active={p.active} payload={p.payload} label={p.label} currency={base} />} />
                  <Bar
                    dataKey="value"
                    name="Spend"
                    radius={[0, 4, 4, 0]}
                    label={{ position: "right", formatter: (v: unknown) => (model.total ? `${Math.round((Number(v) / model.total) * 100)}%` : ""), fill: "var(--muted)", fontSize: 11 }}
                  >
                    {model.byCategory.map((c) => (
                      <Cell key={c.name} fill={c.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
        <p className="text-[12px] text-subtle">
          Bank statements and purchase orders are excluded from spend. Amounts are converted with fixed demo FX rates (1 USD = ₦1,550 = £0.79).
        </p>
      </div>
    </>
  );
}
