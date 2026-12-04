import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { config } from "../config";
import { database, ensureSchema, type Sql } from "../db";
import type { DatabaseShape } from "./types";

/**
 * Where a workspace's JSON document lives. Writes are compare-and-swap on `rev`
 * so two serverless instances can't silently overwrite each other.
 */
export interface WorkspaceStore {
  read(workspace: string): Promise<{ db: DatabaseShape; rev: number } | null>;
  /** Returns the new revision, or null if someone else wrote first. `expectedRev` null means "create". */
  write(workspace: string, db: DatabaseShape, expectedRev: number | null): Promise<number | null>;
}

/** Local development: one JSON file per workspace, replaced atomically. */
export class FileWorkspaceStore implements WorkspaceStore {
  private file(workspace: string) {
    return path.join(config.dataDir, "workspaces", `${workspace}.json`);
  }

  async read(workspace: string) {
    try {
      const db = JSON.parse(await fs.readFile(this.file(workspace), "utf8")) as DatabaseShape;
      return { db, rev: 0 };
    } catch {
      return null;
    }
  }

  async write(workspace: string, db: DatabaseShape) {
    const file = this.file(workspace);
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(db), "utf8");
    await fs.rename(tmp, file);
    return 0;
  }
}

/** Hosted: a jsonb row per workspace in Postgres. */
export class PostgresWorkspaceStore implements WorkspaceStore {
  constructor(private readonly sql: Sql) {}

  async read(workspace: string) {
    await ensureSchema(this.sql);
    const rows = (await this.sql`select data, rev from paperpilot_workspaces where id = ${workspace}`) as { data: DatabaseShape; rev: number }[];
    return rows[0] ? { db: rows[0].data, rev: rows[0].rev } : null;
  }

  async write(workspace: string, db: DatabaseShape, expectedRev: number | null) {
    await ensureSchema(this.sql);
    const json = JSON.stringify(db);
    const rows = (
      expectedRev === null
        ? await this.sql`
            insert into paperpilot_workspaces (id, data, rev) values (${workspace}, ${json}::jsonb, 1)
            on conflict (id) do nothing returning rev`
        : await this.sql`
            update paperpilot_workspaces set data = ${json}::jsonb, rev = rev + 1, updated_at = now()
            where id = ${workspace} and rev = ${expectedRev} returning rev`
    ) as { rev: number }[];
    return rows[0]?.rev ?? null;
  }
}

const globalForStore = globalThis as unknown as { __ppStore?: WorkspaceStore };

export function workspaceStore(): WorkspaceStore {
  if (!globalForStore.__ppStore) {
    const sql = database();
    globalForStore.__ppStore = sql ? new PostgresWorkspaceStore(sql) : new FileWorkspaceStore();
  }
  return globalForStore.__ppStore;
}

/** Sample workspaces are throwaway: clear out ones nobody has touched in a week. */
export async function pruneSampleWorkspaces() {
  const sql = database();
  if (!sql) return;
  await ensureSchema(sql);
  await sql`delete from paperpilot_files where workspace like 'sample-%' and created_at < now() - interval '8 days'`;
  await sql`delete from paperpilot_workspaces where id like 'sample-%' and updated_at < now() - interval '8 days'`;
}
