import { workspaceOf } from "@/lib/api";
import { unauthorized } from "@/lib/auth/session";
import { getRepository } from "@/lib/repository";

/** Put the workspace back to how it started (sample data for sample workspaces, empty otherwise). */
export async function POST(request: Request) {
  const ws = workspaceOf(request);
  if (!ws) return unauthorized();
  await getRepository(ws).reset();
  return Response.json({ ok: true });
}
