import { getRepository } from "@/lib/repository";

/** Restore the seeded demo dataset (history, rules, integrations, activity). */
export async function POST() {
  await getRepository().reset();
  return Response.json({ ok: true });
}
