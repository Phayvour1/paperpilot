"use client";

import {
  CheckCircle2,
  CircleSlash,
  Download,
  FileSpreadsheet,
  FlaskConical,
  Loader2,
  Pencil,
  Plus,
  Send,
  Sheet,
  MessageSquare,
  Trash2,
  Webhook,
  XCircle,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState, type ReactNode } from "react";
import { PageHeader } from "@/components/app/bits";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge, Card, CardDescription, CardHeader, CardTitle, Input, Label, Switch } from "@/components/ui/primitives";
import { broadcastRefresh, requestJson, useJson } from "@/lib/client/use-json";
import { formatRelative } from "@/lib/format";
import { ACTION_LABELS, describeCondition } from "@/lib/rules";
import type { RuleInput } from "@/lib/rule-schema";
import type { ActivityEntry, AutomationRule, DocumentView, IntegrationSettings } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EMPTY_RULE, RuleBuilder } from "./rule-builder";

interface DeliveryResult {
  ok: boolean;
  status: number | null;
  durationMs: number;
  responseSnippet: string;
  error?: string;
}

const ACTION_ICON = { slack_approval: MessageSquare, webhook: Webhook, google_sheets: Sheet, auto_approve: CheckCircle2, flag_review: Zap } as const;

/* ------------------------------------------------------------------ Exports */

function ExportsCard({ docs }: { docs: DocumentView[] }) {
  const [scope, setScope] = useState<"approved" | "all">("approved");
  const count = docs.filter((d) => d.extraction && (scope === "all" ? d.status !== "failed" : d.status === "approved")).length;
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Export</CardTitle>
          <CardDescription>Real files — documents plus a line-items sheet.</CardDescription>
        </div>
        <FileSpreadsheet className="size-5 text-muted" />
      </CardHeader>
      <div className="space-y-4 p-5">
        <div className="inline-flex rounded-lg border border-border bg-background p-0.5 text-[13px]" role="radiogroup" aria-label="Export scope">
          {(["approved", "all"] as const).map((s) => (
            <button
              key={s}
              role="radio"
              aria-checked={scope === s}
              onClick={() => setScope(s)}
              className={cn("rounded-md px-3 py-1 font-medium transition-colors", scope === s ? "bg-foreground text-background" : "text-muted hover:text-foreground")}
            >
              {s === "approved" ? "Approved only" : "All extracted"}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <a href={`/api/export?format=csv&scope=${scope}`} download className={buttonVariants({ variant: "outline" })} data-testid="export-csv">
            <Download /> CSV
          </a>
          <a href={`/api/export?format=xlsx&scope=${scope}`} download className={buttonVariants({ variant: "ink" })} data-testid="export-xlsx">
            <Download /> Excel (.xlsx)
          </a>
        </div>
        <p className="text-[12.5px] text-muted">{count} documents will be exported.</p>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------- Destinations */

function Section({ icon: Icon, title, description, enabled, onToggle, children }: { icon: typeof Webhook; title: string; description: string; enabled: boolean; onToggle: (v: boolean) => void; children: ReactNode }) {
  return (
    <div className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-2">
            <Icon className="size-4" />
          </span>
          <div>
            <div className="text-[14px] font-semibold">{title}</div>
            <div className="text-[12.5px] text-muted">{description}</div>
          </div>
        </div>
        <Switch checked={enabled} onCheckedChange={onToggle} label={`Enable ${title}`} />
      </div>
      <div className="mt-4 space-y-3">{children}</div>
    </div>
  );
}

function DestinationsCard({ initial }: { initial: IntegrationSettings }) {
  const [settings, setSettings] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [test, setTest] = useState<{ result: DeliveryResult; payload: unknown } | null>(null);
  const [sheetPreview, setSheetPreview] = useState<{ rowCount: number; sheetName: string } | null>(null);
  const dirty = JSON.stringify(settings) !== JSON.stringify(initial);

  async function save() {
    setSaving(true);
    setSaved(null);
    try {
      await requestJson("/api/integrations", { method: "PUT", body: JSON.stringify(settings) });
      setSaved("Saved");
      broadcastRefresh();
    } catch (e) {
      setSaved(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  async function sendTest() {
    setTesting(true);
    setTest(null);
    try {
      const res = await requestJson<{ result: DeliveryResult; payload: unknown }>("/api/integrations/webhook/test", {
        method: "POST",
        body: JSON.stringify({ url: settings.webhook.url, secret: settings.webhook.secret || undefined }),
      });
      setTest(res);
      broadcastRefresh();
    } catch (e) {
      setTest({ result: { ok: false, status: null, durationMs: 0, responseSnippet: "", error: e instanceof Error ? e.message : "Failed" }, payload: null });
    } finally {
      setTesting(false);
    }
  }

  async function previewSheets() {
    const res = await requestJson<{ rowCount: number; sheetName: string }>("/api/integrations/sheets/sync", { method: "POST" });
    setSheetPreview(res);
    broadcastRefresh();
  }

  const w = settings.webhook;
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Destinations</CardTitle>
          <CardDescription>Where approved data goes next.</CardDescription>
        </div>
        <Button size="sm" onClick={() => void save()} disabled={!dirty || saving}>
          {saving && <Loader2 className="animate-spin" />} {dirty ? "Save changes" : saved ?? "Saved"}
        </Button>
      </CardHeader>
      <div className="divide-y divide-border">
        <Section icon={Webhook} title="Webhook" description="Zapier · n8n · Make · your own API" enabled={w.enabled} onToggle={(v) => setSettings({ ...settings, webhook: { ...w, enabled: v } })}>
          <div className="space-y-1.5">
            <Label htmlFor="wh-url">Endpoint URL</Label>
            <Input id="wh-url" value={w.url} onChange={(e) => setSettings({ ...settings, webhook: { ...w, url: e.target.value } })} placeholder="https://hooks.zapier.com/hooks/catch/…" />
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="wh-secret">Signing secret (optional)</Label>
              <Input id="wh-secret" type="password" value={w.secret} onChange={(e) => setSettings({ ...settings, webhook: { ...w, secret: e.target.value } })} placeholder="HMAC-SHA256 → X-PaperPilot-Signature" />
            </div>
            <Button variant="outline" onClick={() => void sendTest()} disabled={!w.url || testing} data-testid="send-test-webhook">
              {testing ? <Loader2 className="animate-spin" /> : <Send />} Send test
            </Button>
          </div>
          <label className="flex items-center gap-2 text-[13px] text-muted">
            <Switch checked={w.sendOnApprove} onCheckedChange={(v) => setSettings({ ...settings, webhook: { ...w, sendOnApprove: v } })} label="Send on approval" />
            POST every approved document automatically
          </label>
          <AnimatePresence>
            {test && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className={cn("rounded-lg border p-3 text-[12.5px]", test.result.ok ? "border-success/25 bg-success-soft" : "border-danger/25 bg-danger-soft")} data-testid="webhook-result">
                <div className={cn("flex items-center gap-1.5 font-semibold", test.result.ok ? "text-success" : "text-danger")}>
                  {test.result.ok ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
                  {test.result.ok ? `Delivered — HTTP ${test.result.status} in ${test.result.durationMs} ms` : `Failed — ${test.result.error ?? `HTTP ${test.result.status}`}`}
                </div>
                {test.payload !== null && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-muted">Payload sent</summary>
                    <pre className="mt-2 max-h-48 overflow-auto rounded-md bg-background p-2 font-mono text-[11px]">{JSON.stringify(test.payload, null, 2)}</pre>
                  </details>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </Section>

        <Section
          icon={MessageSquare}
          title="Slack approvals"
          description="Incoming webhook for approval requests"
          enabled={settings.slack.enabled}
          onToggle={(v) => setSettings({ ...settings, slack: { ...settings.slack, enabled: v } })}
        >
          <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
            <Input aria-label="Slack incoming webhook URL" value={settings.slack.webhookUrl} onChange={(e) => setSettings({ ...settings, slack: { ...settings.slack, webhookUrl: e.target.value } })} placeholder="https://hooks.slack.com/services/…" />
            <Input aria-label="Default channel" value={settings.slack.channel} onChange={(e) => setSettings({ ...settings, slack: { ...settings.slack, channel: e.target.value } })} placeholder="#finance" />
          </div>
          <p className="text-[12px] text-subtle">Without a URL, Slack actions are simulated and logged below.</p>
        </Section>

        <Section
          icon={Sheet}
          title="Google Sheets"
          description="Append approved rows to a spreadsheet"
          enabled={settings.googleSheets.enabled}
          onToggle={(v) => setSettings({ ...settings, googleSheets: { ...settings.googleSheets, enabled: v } })}
        >
          <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
            <Input aria-label="Spreadsheet ID" value={settings.googleSheets.spreadsheetId} onChange={(e) => setSettings({ ...settings, googleSheets: { ...settings.googleSheets, spreadsheetId: e.target.value } })} placeholder="Spreadsheet ID" />
            <Input aria-label="Sheet name" value={settings.googleSheets.sheetName} onChange={(e) => setSettings({ ...settings, googleSheets: { ...settings.googleSheets, sheetName: e.target.value } })} placeholder="Sheet1" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => void previewSheets()}>
              Preview sync
            </Button>
            <Badge tone="warning">
              <FlaskConical /> Documented stub
            </Badge>
            {sheetPreview && (
              <span className="text-[12.5px] text-muted">
                {sheetPreview.rowCount} rows ready for “{sheetPreview.sheetName}”
              </span>
            )}
          </div>
        </Section>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------- Rules */

function RuleRow({ rule, onToggle, onEdit, onDelete }: { rule: AutomationRule; onToggle: (v: boolean) => void; onEdit: () => void; onDelete: () => void }) {
  const Icon = ACTION_ICON[rule.action.type];
  return (
    <div className={cn("flex gap-4 px-5 py-4", !rule.enabled && "opacity-60")}>
      <span className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl", rule.enabled ? "bg-primary-soft text-primary" : "bg-surface-2 text-muted")}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[14px] font-semibold">{rule.name}</span>
          <Badge tone="neutral">on {rule.trigger}</Badge>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="font-mono text-[11.5px] font-semibold text-primary">WHEN</span>
          {rule.conditions.length === 0 ? (
            <span className="text-muted">any document</span>
          ) : (
            rule.conditions.map((c, i) => (
              <span key={i} className="flex items-center gap-1.5">
                {i > 0 && <span className="font-mono text-[11px] text-subtle uppercase">{rule.match === "all" ? "and" : "or"}</span>}
                <span className="rounded-md border border-border bg-background px-1.5 py-0.5">{describeCondition(c)}</span>
              </span>
            ))
          )}
          <span className="font-mono text-[11.5px] font-semibold text-success">→</span>
          <span className="rounded-md bg-accent px-1.5 py-0.5 font-medium text-accent-ink">
            {ACTION_LABELS[rule.action.type]}
            {rule.action.target ? ` · ${rule.action.target}` : ""}
          </span>
        </div>
        <div className="mt-1.5 text-[12px] text-subtle">
          {rule.runCount} run{rule.runCount === 1 ? "" : "s"}
          {rule.lastTriggeredAt ? ` · last ${formatRelative(rule.lastTriggeredAt)}` : " · never triggered"}
        </div>
      </div>
      <div className="flex shrink-0 items-start gap-1">
        <Switch checked={rule.enabled} onCheckedChange={onToggle} label={`Enable ${rule.name}`} className="mt-2 mr-1" />
        <button aria-label="Edit rule" onClick={onEdit} className="rounded-md p-2 text-subtle hover:bg-surface-2 hover:text-foreground">
          <Pencil className="size-4" />
        </button>
        <button aria-label="Delete rule" onClick={onDelete} className="rounded-md p-2 text-subtle hover:bg-danger-soft hover:text-danger">
          <Trash2 className="size-4" />
        </button>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- Activity */

const STATUS_ICON = {
  success: <CheckCircle2 className="size-4 text-success" />,
  simulated: <FlaskConical className="size-4 text-warning" />,
  failed: <XCircle className="size-4 text-danger" />,
  skipped: <CircleSlash className="size-4 text-subtle" />,
};

function ActivityCard({ activity }: { activity: ActivityEntry[] }) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Activity</CardTitle>
          <CardDescription>Every rule run, delivery and export.</CardDescription>
        </div>
      </CardHeader>
      <ul className="max-h-[420px] divide-y divide-border overflow-y-auto">
        {activity.map((a) => (
          <li key={a.id} className="flex gap-3 px-5 py-3">
            <span className="mt-0.5">{STATUS_ICON[a.status]}</span>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <span className="text-[13px] font-medium">{a.title}</span>
                <span className="shrink-0 text-[11.5px] text-subtle">{formatRelative(a.at)}</span>
              </div>
              <div className="mt-0.5 truncate text-[12px] text-muted">{a.detail}</div>
            </div>
          </li>
        ))}
        {activity.length === 0 && <li className="px-5 py-8 text-center text-[13px] text-muted">No activity yet.</li>}
      </ul>
    </Card>
  );
}

/* ---------------------------------------------------------------- Workspace */

export function AutomationsWorkspace() {
  const rules = useJson<{ rules: AutomationRule[] }>("/api/rules");
  const integrations = useJson<{ integrations: IntegrationSettings; activity: ActivityEntry[] }>("/api/integrations", { refreshMs: () => 6000 });
  const documents = useJson<{ documents: DocumentView[] }>("/api/documents");
  const [editing, setEditing] = useState<{ id: string | null; rule: RuleInput } | null>(null);
  const [saving, setSaving] = useState(false);

  const docs = useMemo(() => documents.data?.documents ?? [], [documents.data]);

  async function saveRule(input: RuleInput) {
    setSaving(true);
    try {
      if (editing?.id) await requestJson(`/api/rules/${editing.id}`, { method: "PUT", body: JSON.stringify(input) });
      else await requestJson("/api/rules", { method: "POST", body: JSON.stringify(input) });
      setEditing(null);
      rules.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function toggle(rule: AutomationRule, enabled: boolean) {
    rules.setData((d) => d && { rules: d.rules.map((r) => (r.id === rule.id ? { ...r, enabled } : r)) });
    await requestJson(`/api/rules/${rule.id}`, { method: "PUT", body: JSON.stringify({ enabled }) });
  }

  async function remove(rule: AutomationRule) {
    if (!confirm(`Delete “${rule.name}”?`)) return;
    await requestJson(`/api/rules/${rule.id}`, { method: "DELETE" });
    rules.refresh();
  }

  return (
    <>
      <PageHeader
        title="Exports & automations"
        description="Route approved data to spreadsheets, chat and workflow tools — automatically."
        actions={
          <Button onClick={() => setEditing({ id: null, rule: EMPTY_RULE })}>
            <Plus /> New rule
          </Button>
        }
      />
      <div className="mx-auto grid max-w-[1400px] gap-5 px-4 py-5 sm:px-8 sm:py-7 xl:grid-cols-[1.35fr_1fr]">
        <div className="min-w-0 space-y-5">
          <AnimatePresence>
            {editing && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <RuleBuilder key={editing.id ?? "new"} initial={editing.rule} docs={docs} saving={saving} onCancel={() => setEditing(null)} onSave={(r) => void saveRule(r)} />
              </motion.div>
            )}
          </AnimatePresence>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Automation rules</CardTitle>
                <CardDescription>Evaluated every time a document is extracted or approved.</CardDescription>
              </div>
              <Badge tone="neutral">{rules.data?.rules.filter((r) => r.enabled).length ?? "–"} active</Badge>
            </CardHeader>
            <div className="divide-y divide-border">
              {rules.data
                ? rules.data.rules.map((r) => (
                    <RuleRow
                      key={r.id}
                      rule={r}
                      onToggle={(v) => void toggle(r, v)}
                      onEdit={() => setEditing({ id: r.id, rule: { name: r.name, enabled: r.enabled, trigger: r.trigger, match: r.match, conditions: r.conditions, action: r.action } })}
                      onDelete={() => void remove(r)}
                    />
                  ))
                : Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton m-5 h-14 rounded-lg" />)}
            </div>
          </Card>
          {integrations.data && <ActivityCard activity={integrations.data.activity} />}
        </div>
        <div className="min-w-0 space-y-5">
          <ExportsCard docs={docs} />
          {integrations.data ? <DestinationsCard initial={integrations.data.integrations} key={JSON.stringify(integrations.data.integrations)} /> : <div className="skeleton h-96 rounded-2xl" />}
        </div>
      </div>
    </>
  );
}
