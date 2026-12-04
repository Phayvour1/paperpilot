import { jsonError, workspaceOf } from "@/lib/api";
import { unauthorized } from "@/lib/auth/session";
import { getRepository } from "@/lib/repository";
import { RuleInputSchema } from "@/lib/rule-schema";

export async function PUT(request: Request, ctx: RouteContext<"/api/rules/[id]">) {
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  const { id } = await ctx.params;
  const parsed = RuleInputSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid rule.", 400, { issues: parsed.error.issues });
  const repo = getRepository(ws);
  const existing = (await repo.listRules()).find((r) => r.id === id);
  if (!existing) return jsonError("Rule not found.", 404);
  return Response.json({ rule: await repo.saveRule({ ...existing, ...parsed.data }) });
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/rules/[id]">) {
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  const { id } = await ctx.params;
  const removed = await getRepository(ws).deleteRule(id);
  return removed ? new Response(null, { status: 204 }) : jsonError("Rule not found.", 404);
}
