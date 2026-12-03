"use client";

import { Plus, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/primitives";
import { ACTION_LABELS, NUMERIC_FIELDS, OPERATOR_LABELS, RULE_FIELD_LABELS, operatorsFor, ruleMatches } from "@/lib/rules";
import type { RuleInput } from "@/lib/rule-schema";
import { CURRENCIES, DOC_TYPE_LABELS, type AutomationRule, type DocumentView, type RuleActionType, type RuleCondition, type RuleField } from "@/lib/types";

export const EMPTY_RULE: RuleInput = {
  name: "",
  enabled: true,
  trigger: "extracted",
  match: "all",
  conditions: [{ field: "vendor", operator: "contains", value: "" }],
  action: { type: "slack_approval", target: "#finance-approvals" },
};

function defaultCondition(field: RuleField): RuleCondition {
  if (field === "total") return { field, operator: "gt", value: 500000, currency: "NGN" };
  if (field === "confidence") return { field, operator: "lt", value: 0.9 };
  if (field === "docType") return { field, operator: "equals", value: "invoice" };
  if (field === "currency") return { field, operator: "equals", value: "NGN" };
  return { field, operator: "contains", value: "" };
}

export function RuleBuilder({
  initial,
  docs,
  onCancel,
  onSave,
  saving,
}: {
  initial: RuleInput;
  docs: DocumentView[];
  onCancel: () => void;
  onSave: (rule: RuleInput) => void;
  saving: boolean;
}) {
  const [rule, setRule] = useState<RuleInput>(initial);

  const extracted = useMemo(() => docs.filter((d) => d.extraction), [docs]);
  const matches = useMemo(() => {
    const probe: AutomationRule = { ...rule, id: "preview", runCount: 0, lastTriggeredAt: null, createdAt: "" };
    return extracted.filter((d) => ruleMatches(probe, d));
  }, [rule, extracted]);

  function setCondition(i: number, next: RuleCondition) {
    setRule((r) => ({ ...r, conditions: r.conditions.map((c, idx) => (idx === i ? next : c)) }));
  }

  const needsTarget = rule.action.type === "slack_approval" || rule.action.type === "google_sheets";
  const valid = rule.name.trim().length > 0 && rule.conditions.every((c) => String(c.value).trim() !== "");

  return (
    <div className="rounded-2xl border-2 border-primary/30 bg-surface p-5 shadow-lift">
      <div className="flex items-center justify-between">
        <h3 className="text-[15px] font-semibold">{initial.name ? "Edit rule" : "New automation rule"}</h3>
        <button aria-label="Close" onClick={onCancel} className="rounded-md p-1 text-muted hover:bg-surface-2">
          <X className="size-4" />
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
        <div className="space-y-1.5">
          <Label htmlFor="rule-name">Name</Label>
          <Input id="rule-name" value={rule.name} onChange={(e) => setRule({ ...rule, name: e.target.value })} placeholder="e.g. Large invoices need CFO approval" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rule-trigger">Runs when a document is</Label>
          <Select id="rule-trigger" value={rule.trigger} onChange={(e) => setRule({ ...rule, trigger: e.target.value as RuleInput["trigger"] })}>
            <option value="extracted">extracted</option>
            <option value="approved">approved</option>
          </Select>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-border bg-background p-3">
        <div className="mb-2 flex items-center gap-2 text-[13px]">
          <span className="font-mono font-semibold text-primary">WHEN</span>
          <Select value={rule.match} onChange={(e) => setRule({ ...rule, match: e.target.value as "all" | "any" })} className="h-7 w-auto text-[12.5px]" aria-label="Match mode">
            <option value="all">all</option>
            <option value="any">any</option>
          </Select>
          <span className="text-muted">of these conditions match</span>
        </div>
        <div className="space-y-2">
          {rule.conditions.map((c, i) => (
            <div key={i} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[150px_90px_1fr_auto]">
              <Select value={c.field} onChange={(e) => setCondition(i, defaultCondition(e.target.value as RuleField))} aria-label="Field" className="col-span-2 sm:col-span-1">
                {Object.entries(RULE_FIELD_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
              <Select value={c.operator} onChange={(e) => setCondition(i, { ...c, operator: e.target.value as RuleCondition["operator"] })} aria-label="Operator">
                {operatorsFor(c.field).map((op) => (
                  <option key={op} value={op}>
                    {OPERATOR_LABELS[op]}
                  </option>
                ))}
              </Select>
              <div className="col-span-2 flex gap-2 sm:col-span-1">
                {c.field === "docType" ? (
                  <Select value={String(c.value)} onChange={(e) => setCondition(i, { ...c, value: e.target.value })} aria-label="Value">
                    {Object.entries(DOC_TYPE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </Select>
                ) : c.field === "currency" ? (
                  <Select value={String(c.value)} onChange={(e) => setCondition(i, { ...c, value: e.target.value })} aria-label="Value">
                    {CURRENCIES.map((cur) => (
                      <option key={cur}>{cur}</option>
                    ))}
                  </Select>
                ) : (
                  <Input
                    aria-label="Value"
                    value={c.field === "confidence" ? Math.round(Number(c.value) * 100) : String(c.value)}
                    inputMode={NUMERIC_FIELDS.includes(c.field) ? "decimal" : undefined}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (c.field === "confidence") setCondition(i, { ...c, value: Math.min(100, Number(raw) || 0) / 100 });
                      else if (c.field === "total") setCondition(i, { ...c, value: Number(raw.replace(/[^0-9.]/g, "")) || 0 });
                      else setCondition(i, { ...c, value: raw });
                    }}
                    placeholder={c.field === "confidence" ? "%" : "Value"}
                  />
                )}
                {c.field === "total" && (
                  <Select value={c.currency ?? "NGN"} onChange={(e) => setCondition(i, { ...c, currency: e.target.value as RuleCondition["currency"] })} className="w-24" aria-label="Currency">
                    {CURRENCIES.map((cur) => (
                      <option key={cur}>{cur}</option>
                    ))}
                  </Select>
                )}
              </div>
              <button
                aria-label="Remove condition"
                onClick={() => setRule({ ...rule, conditions: rule.conditions.filter((_, idx) => idx !== i) })}
                className="row-start-1 flex size-9 items-center justify-center rounded-lg text-subtle hover:bg-danger-soft hover:text-danger sm:row-start-auto"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>
        {rule.conditions.length < 8 && (
          <Button size="sm" variant="ghost" className="mt-2" onClick={() => setRule({ ...rule, conditions: [...rule.conditions, defaultCondition("total")] })}>
            <Plus /> Add condition
          </Button>
        )}
      </div>

      <div className="mt-3 grid gap-3 rounded-xl border border-border bg-background p-3 sm:grid-cols-[auto_1fr_1fr] sm:items-center">
        <span className="font-mono text-[13px] font-semibold text-success">THEN</span>
        <Select value={rule.action.type} onChange={(e) => setRule({ ...rule, action: { type: e.target.value as RuleActionType, target: rule.action.target } })} aria-label="Action">
          {Object.entries(ACTION_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
        {needsTarget ? (
          <Input
            aria-label="Target"
            value={rule.action.target ?? ""}
            onChange={(e) => setRule({ ...rule, action: { ...rule.action, target: e.target.value } })}
            placeholder={rule.action.type === "slack_approval" ? "#channel" : "Sheet name"}
          />
        ) : (
          <span className="text-[12.5px] text-muted">{rule.action.type === "webhook" ? "Uses the webhook destination configured on this page." : "No extra settings."}</span>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12.5px] text-muted">
          Preview: matches <b className="text-foreground">{matches.length}</b> of {extracted.length} existing documents
          {matches.length > 0 && <span className="text-subtle"> — e.g. {matches.slice(0, 2).map((d) => d.summary.vendor).join(", ")}</span>}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={() => onSave(rule)} disabled={!valid || saving}>
            Save rule
          </Button>
        </div>
      </div>
    </div>
  );
}
