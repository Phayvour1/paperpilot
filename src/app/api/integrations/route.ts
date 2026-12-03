import { connection } from "next/server";
import { z } from "zod";
import { jsonError } from "@/lib/api";
import { getRepository } from "@/lib/repository";
import { assertSafeUrl } from "@/lib/integrations/webhook";

export async function GET() {
  await connection();
  const repo = getRepository();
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
  const parsed = Settings.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid settings.", 400, { issues: parsed.error.issues });
  try {
    if (parsed.data.webhook.url) await assertSafeUrl(parsed.data.webhook.url);
    if (parsed.data.slack.webhookUrl) await assertSafeUrl(parsed.data.slack.webhookUrl);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Invalid URL.", 400);
  }
  return Response.json({ integrations: await getRepository().saveIntegrations(parsed.data) });
}
