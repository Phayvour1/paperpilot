import { connection } from "next/server";
import { z } from "zod";
import { jsonError, workspaceOf } from "@/lib/api";
import { unauthorized } from "@/lib/auth/session";
import { getRepository } from "@/lib/repository";
import { assertSafeUrl } from "@/lib/integrations/webhook";

export async function GET(request: Request) {
  await connection();
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  const repo = getRepository(ws);
  const [integrations, activity] = await Promise.all([repo.getIntegrations(), repo.listActivity(40)]);
  return Response.json({ integrations, activity });
}

const urlOrEmpty = z.string().trim().max(500);
const Settings = z.object({
  webhook: z.object({ enabled: z.boolean(), url: urlOrEmpty, secret: z.string().max(200), sendOnApprove: z.boolean() }),
  slack: z.object({ enabled: z.boolean(), webhookUrl: urlOrEmpty, channel: z.string().trim().max(80) }),
  googleSheets: z.object({ enabled: z.boolean(), spreadsheetId: z.string().trim().max(200), sheetName: z.string().trim().max(100) }),
});

export async function PUT(request: Request) {
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  const parsed = Settings.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid settings.", 400, { issues: parsed.error.issues });
  try {
    if (parsed.data.webhook.url) await assertSafeUrl(parsed.data.webhook.url);
    if (parsed.data.slack.webhookUrl) await assertSafeUrl(parsed.data.slack.webhookUrl);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Invalid URL.", 400);
  }
  return Response.json({ integrations: await getRepository(ws).saveIntegrations(parsed.data) });
}
