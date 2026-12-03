import { jsonError } from "@/lib/api";
import { getRepository } from "@/lib/repository";
import { RuleInputSchema } from "@/lib/rule-schema";

export async function PUT(request: Request, ctx: RouteContext<"/api/rules/[id]">) {
  const { id } = await ctx.params;
  const parsed = RuleInputSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid rule.", 400, { issues: parsed.error.issues });
  const repo = getRepository();
  const existing = (await repo.listRules()).find((r) => r.id === id);
  if (!existing) return jsonError("Rule not found.", 404);
  return Response.json({ rule: await repo.saveRule({ ...existing, ...parsed.data }) });
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/rules/[id]">) {
  const { id } = await ctx.params;
  const removed = await getRepository().deleteRule(id);
  return removed ? new Response(null, { status: 204 }) : jsonError("Rule not found.", 404);
}
