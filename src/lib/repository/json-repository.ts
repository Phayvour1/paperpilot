import { promises as fs } from "node:fs";
import path from "node:path";
import { nanoid } from "nanoid";
import { buildSeed, DB_VERSION } from "../samples/seed";
import type { ActivityEntry, AutomationRule, DocumentRecord, IntegrationSettings } from "../types";
import type { DatabaseShape, Repository } from "./types";

/**
 * A small JSON-file store with an in-process write queue.
 *
 * Good for a single-instance demo (and for Vercel previews, where it lives in /tmp).
 * Every mutation goes through `mutate`, which serialises writes and replaces the file
 * atomically (write temp file → rename), so a crash never leaves half-written JSON.
 */
export class JsonFileRepository implements Repository {
  private cache: DatabaseShape | null = null;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly filePath: string) {}

  private async load(): Promise<DatabaseShape> {
    if (this.cache) return this.cache;
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(raw) as DatabaseShape;
      if (parsed.version !== DB_VERSION) throw new Error("schema version changed");
      this.cache = parsed;
    } catch {
      this.cache = buildSeed();
      await this.persist(this.cache);
    }
    return this.cache;
  }

  private async persist(db: DatabaseShape) {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const tmp = `${this.filePath}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
    await fs.rename(tmp, this.filePath);
  }

  private mutate<T>(fn: (db: DatabaseShape) => T): Promise<T> {
    const run = this.queue.then(async () => {
      const db = await this.load();
      const result = fn(db);
      await this.persist(db);
      return result;
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  async listDocuments() {
    const db = await this.load();
    return [...db.documents].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  }

  async getDocument(id: string) {
    const db = await this.load();
    return db.documents.find((d) => d.id === id) ?? null;
  }

  createDocuments(docs: DocumentRecord[]) {
    return this.mutate((db) => {
      db.documents.push(...docs);
    });
  }

  updateDocument(id: string, update: (doc: DocumentRecord) => DocumentRecord) {
    return this.mutate((db) => {
      const index = db.documents.findIndex((d) => d.id === id);
      if (index === -1) return null;
      const next = { ...update(structuredClone(db.documents[index])), updatedAt: new Date().toISOString() };
      db.documents[index] = next;
      return next;
    });
  }

  deleteDocument(id: string) {
    return this.mutate((db) => {
      const before = db.documents.length;
      db.documents = db.documents.filter((d) => d.id !== id);
      return db.documents.length !== before;
    });
  }

  async listRules() {
    return (await this.load()).rules;
  }

  saveRule(rule: AutomationRule) {
    return this.mutate((db) => {
      const index = db.rules.findIndex((r) => r.id === rule.id);
      if (index === -1) db.rules.push(rule);
      else db.rules[index] = rule;
      return rule;
    });
  }

  deleteRule(id: string) {
    return this.mutate((db) => {
      const before = db.rules.length;
      db.rules = db.rules.filter((r) => r.id !== id);
      return db.rules.length !== before;
    });
  }

  async getIntegrations() {
    return (await this.load()).integrations;
  }

  saveIntegrations(settings: IntegrationSettings) {
    return this.mutate((db) => {
      db.integrations = settings;
      return settings;
    });
  }

  async listActivity(limit = 50) {
    const db = await this.load();
    return [...db.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
  }

  addActivity(entry: Omit<ActivityEntry, "id" | "at">) {
    return this.mutate((db) => {
      const full: ActivityEntry = { ...entry, id: `act_${nanoid(10)}`, at: new Date().toISOString() };
      db.activity.unshift(full);
      db.activity = db.activity.slice(0, 200);
      return full;
    });
  }

  reset() {
    return this.mutate((db) => {
      Object.assign(db, buildSeed());
    });
  }
}
