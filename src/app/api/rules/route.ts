import { nanoid } from "nanoid";
import { connection } from "next/server";
import { jsonError, workspaceOf } from "@/lib/api";
import { unauthorized } from "@/lib/auth/session";
import { getRepository } from "@/lib/repository";
import { RuleInputSchema } from "@/lib/rule-schema";
import type { AutomationRule } from "@/lib/types";

export async function GET(request: Request) {
  await connection();
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  return Response.json({ rules: await getRepository(ws).listRules() });
}

export async function POST(request: Request) {
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  const parsed = RuleInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid rule.", 400, { issues: parsed.error.issues });
  const rule: AutomationRule = {
    ...parsed.data,
    id: `rule_${nanoid(10)}`,
    runCount: 0,
    lastTriggeredAt: null,
    createdAt: new Date().toISOString(),
  };
  return Response.json({ rule: await getRepository(ws).saveRule(rule) }, { status: 201 });
}
