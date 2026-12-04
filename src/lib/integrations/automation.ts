import "server-only";
import { toView } from "../checks";
import { toPayload } from "../export";
import { formatMoney } from "../format";
import { getRepository } from "../repository";
import { ACTION_LABELS, ruleMatches } from "../rules";
import type { AutomationRule, DocumentView } from "../types";
import { deliverJson } from "./webhook";

async function loadView(workspace: string, id: string): Promise<DocumentView | null> {
  const repo = getRepository(workspace);
  const all = await repo.listDocuments();
  const doc = all.find((d) => d.id === id);
  return doc ? toView(doc, all) : null;
}

function docLine(doc: DocumentView) {
  const s = doc.summary;
  return `${s.vendor ?? doc.fileName} · ${s.documentNumber ?? "no number"} · ${formatMoney(s.total, s.currency)}`;
}

async function executeRule(workspace: string, rule: AutomationRule, doc: DocumentView) {
  const repo = getRepository(workspace);
  const integrations = await repo.getIntegrations();
  const base = { documentId: doc.id };

  switch (rule.action.type) {
    case "slack_approval": {
      const channel = rule.action.target || integrations.slack.channel;
      if (integrations.slack.enabled && integrations.slack.webhookUrl) {
        const res = await deliverJson(
          integrations.slack.webhookUrl,
          {
            text: `:receipt: Approval needed: ${docLine(doc)}`,
            blocks: [
              { type: "section", text: { type: "mrkdwn", text: `*Approval needed* (rule: _${rule.name}_)\n${docLine(doc)}` } },
            ],
          },
          { event: "slack.approval_requested" },
        );
        await repo.addActivity({
          ...base,
          kind: "slack",
          status: res.ok ? "success" : "failed",
          title: `Approval request sent to ${channel}`,
          detail: res.ok ? docLine(doc) : `Slack responded ${res.status ?? ""} ${res.error ?? res.responseSnippet}`.trim(),
        });
      } else {
        await repo.addActivity({
          ...base,
          kind: "slack",
          status: "simulated",
          title: `Approval request posted to ${channel}`,
          detail: `${docLine(doc)}. Add a Slack incoming-webhook URL in Automations to deliver it to Slack.`,
        });
      }
      return;
    }
    case "webhook": {
      if (!integrations.webhook.url) {
        await repo.addActivity({ ...base, kind: "webhook", status: "skipped", title: "Webhook skipped", detail: "No webhook URL configured." });
        return;
      }
      const res = await deliverJson(integrations.webhook.url, { event: `document.${rule.trigger}`, rule: rule.name, document: toPayload(doc) }, {
        secret: integrations.webhook.secret,
        event: `document.${rule.trigger}`,
      });
      await repo.addActivity({
        ...base,
        kind: "webhook",
        status: res.ok ? "success" : "failed",
        title: `Webhook ${res.ok ? "delivered" : "failed"} (HTTP ${res.status ?? "error"})`,
        detail: res.error ?? `${docLine(doc)} · ${res.durationMs} ms`,
      });
      return;
    }
    case "google_sheets": {
      const sheet = rule.action.target || integrations.googleSheets.sheetName;
      await repo.addActivity({
        ...base,
        kind: "sheets",
        status: "simulated",
        title: `Appended 1 row to “${sheet}”`,
        detail: `${docLine(doc)}. Google Sheets delivery is in preview, so the row was recorded here instead.`,
      });
      return;
    }
    case "auto_approve": {
      if (doc.status !== "ready") {
        await repo.addActivity({ ...base, kind: "rule", status: "skipped", title: `Auto-approve skipped`, detail: `${docLine(doc)} has review flags.` });
        return;
      }
      await repo.updateDocument(doc.id, (d) => ({ ...d, status: "approved", reviewedAt: new Date().toISOString(), reviewNote: `Auto-approved by rule “${rule.name}”` }));
      await repo.addActivity({ ...base, kind: "review", status: "success", title: "Auto-approved", detail: docLine(doc) });
      await runAutomations(workspace, doc.id, "approved");
      return;
    }
    case "flag_review": {
      if (doc.status === "ready") await repo.updateDocument(doc.id, (d) => ({ ...d, status: "needs_review" }));
      await repo.addActivity({ ...base, kind: "rule", status: "success", title: "Flagged for review", detail: docLine(doc) });
      return;
    }
  }
}

/** Run every enabled rule for a trigger against one document. Never throws. */
export async function runAutomations(workspace: string, documentId: string, trigger: AutomationRule["trigger"]) {
  const repo = getRepository(workspace);
  try {
    const doc = await loadView(workspace, documentId);
    if (!doc) return;
    const rules = (await repo.listRules()).filter((r) => r.enabled && r.trigger === trigger);

    for (const rule of rules) {
      if (!ruleMatches(rule, doc)) continue;
      await repo.saveRule({ ...rule, runCount: rule.runCount + 1, lastTriggeredAt: new Date().toISOString() });
      await repo.addActivity({ documentId, kind: "rule", status: "success", title: `Rule matched: ${rule.name}`, detail: `${ACTION_LABELS[rule.action.type]} · ${docLine(doc)}` });
      await executeRule(workspace, rule, (await loadView(workspace, documentId)) ?? doc);
    }

    // Destination-level setting: push every approval to the webhook.
    if (trigger === "approved") {
      const { webhook } = await repo.getIntegrations();
      if (webhook.enabled && webhook.sendOnApprove && webhook.url) {
        const fresh = (await loadView(workspace, documentId)) ?? doc;
        const res = await deliverJson(webhook.url, { event: "document.approved", document: toPayload(fresh) }, { secret: webhook.secret, event: "document.approved" });
        await repo.addActivity({
          documentId,
          kind: "webhook",
          status: res.ok ? "success" : "failed",
          title: `Webhook ${res.ok ? "delivered" : "failed"} (HTTP ${res.status ?? "error"})`,
          detail: res.error ?? `document.approved · ${docLine(fresh)} · ${res.durationMs} ms`,
        });
      }
    }
  } catch (error) {
    await repo.addActivity({ documentId, kind: "system", status: "failed", title: "Automation error", detail: error instanceof Error ? error.message : String(error) });
  }
}
