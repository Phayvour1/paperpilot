import { connection } from "next/server";
import { appStatus } from "@/lib/config";

export async function GET() {
  await connection();
  return Response.json(appStatus());
}
