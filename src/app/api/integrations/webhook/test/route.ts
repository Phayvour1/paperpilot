import { z } from "zod";
import { jsonError, listViews, workspaceOf } from "@/lib/api";
import { unauthorized } from "@/lib/auth/session";
import { toPayload } from "@/lib/export";
import { deliverJson } from "@/lib/integrations/webhook";
import { clientIp, takeTokens } from "@/lib/rate-limit";
import { getRepository } from "@/lib/repository";

const Body = z.object({ url: z.string().trim().min(1).max(500), secret: z.string().max(200).optional() });

/**
 * Fire a real test POST to a user-supplied URL with the latest approved document
 * as the payload: the same shape real approvals send.
 */
export async function POST(request: Request) {
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Provide a webhook URL.", 400);

  const limit = takeTokens(`webhook:${clientIp(request.headers)}`, 1);
  if (!limit.ok) return jsonError("Too many test deliveries. Wait a minute.", 429);

  const docs = await listViews(ws);
  const sample = docs.find((d) => d.status === "approved") ?? docs.find((d) => d.extraction);
  const payload = { event: "test", sentAt: new Date().toISOString(), document: sample ? toPayload(sample) : null };

  const result = await deliverJson(parsed.data.url, payload, { secret: parsed.data.secret, event: "test" });
  await getRepository(ws).addActivity({
    documentId: null,
    kind: "webhook",
    status: result.ok ? "success" : "failed",
    title: result.ok ? `Test webhook delivered (HTTP ${result.status})` : `Test webhook failed${result.status ? ` (HTTP ${result.status})` : ""}`,
    detail: result.error ?? `${new URL(parsed.data.url).host} responded in ${result.durationMs} ms`,
  });
  return Response.json({ result, payload });
}
