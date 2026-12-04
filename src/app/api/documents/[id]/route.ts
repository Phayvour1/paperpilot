import { after, connection } from "next/server";
import { z } from "zod";
import { needsReview, computeChecks } from "@/lib/checks";
import { getView, jsonError, workspaceOf } from "@/lib/api";
import { unauthorized } from "@/lib/auth/session";
import { runAutomations } from "@/lib/integrations/automation";
import { getRepository } from "@/lib/repository";
import { deleteUpload } from "@/lib/storage";
import type { DocumentRecord } from "@/lib/types";

export async function GET(request: Request, ctx: RouteContext<"/api/documents/[id]">) {
  await connection();
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  const { id } = await ctx.params;
  const view = await getView(ws, id);
  return view ? Response.json({ document: view }) : jsonError("Document not found.", 404);
}

const FieldEdit = z.object({ key: z.string(), value: z.union([z.string(), z.number(), z.null()]) });
const LineItemEdit = z.object({
  id: z.string(),
  description: z.string().max(500),
  date: z.string().nullable().optional(),
  quantity: z.number().nullable(),
  unitPrice: z.number().nullable(),
  amount: z.number(),
  confidence: z.number().min(0).max(1),
});

const PatchBody = z.object({
  fields: z.array(FieldEdit).max(40).optional(),
  lineItems: z.array(LineItemEdit).max(500).optional(),
  category: z.string().max(60).optional(),
  action: z.enum(["approve", "reject", "reopen"]).optional(),
  note: z.string().max(500).optional(),
});

/** Save reviewer edits and/or approve, reject or reopen a document. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/documents/[id]">) {
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  const { id } = await ctx.params;
  const parsed = PatchBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid request body.", 400, { issues: parsed.error.issues });
  const body = parsed.data;
  const repo = getRepository(ws);

  const existing = await repo.getDocument(id);
  if (!existing) return jsonError("Document not found.", 404);
  if (!existing.extraction) return jsonError("This document has not been extracted yet.", 409);

  const all = await repo.listDocuments();
  const updated = await repo.updateDocument(id, (doc) => {
    const extraction = structuredClone(doc.extraction!);
    for (const edit of body.fields ?? []) {
      const field = extraction.fields.find((f) => f.key === edit.key);
      if (!field || field.value === edit.value) continue;
      field.value = field.kind === "money" && typeof edit.value === "string" ? Number(edit.value.replace(/[^0-9.-]/g, "")) || null : edit.value;
      field.edited = true;
      field.confidence = 1;
    }
    if (body.lineItems) extraction.lineItems = body.lineItems;
    if (body.category) extraction.category = body.category;

    const next: DocumentRecord = { ...doc, extraction };
    if (body.action === "approve") Object.assign(next, { status: "approved", reviewedAt: new Date().toISOString(), reviewNote: body.note ?? null });
    else if (body.action === "reject") Object.assign(next, { status: "rejected", reviewedAt: new Date().toISOString(), reviewNote: body.note ?? null });
    else if (body.action === "reopen" || doc.status === "ready" || doc.status === "needs_review") {
      next.status = needsReview(computeChecks(next, all)) ? "needs_review" : "ready";
      if (body.action === "reopen") next.reviewedAt = null;
    }
    return next;
  });

  if (body.action === "approve" || body.action === "reject") {
    await repo.addActivity({
      documentId: id,
      kind: "review",
      status: "success",
      title: body.action === "approve" ? "Document approved" : "Document rejected",
      detail: `${existing.fileName}${body.note ? `: “${body.note}”` : ""}`,
    });
  }
  if (body.action === "approve") after(() => runAutomations(ws, id, "approved"));

  return updated ? Response.json({ document: await getView(ws, id) }) : jsonError("Document not found.", 404);
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/documents/[id]">) {
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  const { id } = await ctx.params;
  const repo = getRepository(ws);
  const doc = await repo.getDocument(id);
  if (!doc) return jsonError("Document not found.", 404);
  await repo.deleteDocument(id);
  await deleteUpload(ws, doc).catch(() => undefined);
  return new Response(null, { status: 204 });
}
