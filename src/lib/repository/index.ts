import "server-only";
import path from "node:path";
import { config } from "../config";
import { JsonFileRepository } from "./json-repository";
import type { Repository } from "./types";

const globalForRepo = globalThis as unknown as { __paperpilotRepo?: Repository };

/** Process-wide singleton (survives hot reloads and is shared across route bundles). */
export function getRepository(): Repository {
  if (!globalForRepo.__paperpilotRepo) {
    globalForRepo.__paperpilotRepo = new JsonFileRepository(path.join(config.dataDir, "db.json"));
  }
  return globalForRepo.__paperpilotRepo;
}

export type { Repository } from "./types";
