import { neon } from "@neondatabase/serverless";

/**
 * Postgres (Neon) when DATABASE_URL is set, which is how the hosted app runs.
 * Locally, with no database, everything falls back to files under the data dir.
 */
export type Sql = ReturnType<typeof neon>;

const globalForDb = globalThis as unknown as { __ppSql?: Sql | null; __ppSchema?: Promise<void> };

export function database(): Sql | null {
  if (globalForDb.__ppSql === undefined) {
    const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
    globalForDb.__ppSql = url ? neon(url) : null;
  }
  return globalForDb.__ppSql;
}

/** Creates the three tables once per instance. */
export async function ensureSchema(sql: Sql) {
  globalForDb.__ppSchema ??= (async () => {
    await sql`
      create table if not exists paperpilot_users (
        id text primary key,
        name text not null,
        email text not null unique,
        company text not null,
        password_hash text not null,
        created_at timestamptz not null default now()
      )`;
    await sql`
      create table if not exists paperpilot_workspaces (
        id text primary key,
        data jsonb not null,
        rev integer not null default 0,
        updated_at timestamptz not null default now()
      )`;
    await sql`
      create table if not exists paperpilot_files (
        id text primary key,
        workspace text not null,
        mime_type text not null,
        data text not null,
        created_at timestamptz not null default now()
      )`;
  })();
  try {
    await globalForDb.__ppSchema;
  } catch (error) {
    globalForDb.__ppSchema = undefined;
    throw error;
  }
}
