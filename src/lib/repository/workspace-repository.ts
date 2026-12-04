import { nanoid } from "nanoid";
import { DB_VERSION } from "../samples/seed";
import type { ActivityEntry, AutomationRule, DocumentRecord, IntegrationSettings } from "../types";
import type { WorkspaceStore } from "./stores";
import type { DatabaseShape, Repository } from "./types";

const MAX_ATTEMPTS = 5;

/**
 * One workspace = one JSON document. Reads always go to the store (no instance cache,
 * so every serverless instance sees the same data); writes are serialised in-process
 * and retried on a revision conflict.
 */
export class WorkspaceRepository implements Repository {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly workspace: string,
    private readonly store: WorkspaceStore,
    private readonly seed: () => DatabaseShape,
  ) {}

  private async load(): Promise<{ db: DatabaseShape; rev: number | null }> {
    const found = await this.store.read(this.workspace);
    if (found && found.db.version === DB_VERSION) return found;
    const db = this.seed();
    const rev = await this.store.write(this.workspace, db, found ? found.rev : null);
    if (rev === null) {
      const again = await this.store.read(this.workspace);
      if (again) return again;
    }
    return { db, rev };
  }

  private mutate<T>(fn: (db: DatabaseShape) => T): Promise<T> {
    const run = this.queue.then(async () => {
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        const { db, rev } = await this.load();
        const result = fn(db);
        if ((await this.store.write(this.workspace, db, rev)) !== null) return result;
      }
      throw new Error("The workspace is busy. Try again.");
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  async listDocuments() {
    const { db } = await this.load();
    return [...db.documents].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  }

  async getDocument(id: string) {
    const { db } = await this.load();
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
    return (await this.load()).db.rules;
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
    return (await this.load()).db.integrations;
  }

  saveIntegrations(settings: IntegrationSettings) {
    return this.mutate((db) => {
      db.integrations = settings;
      return settings;
    });
  }

  async listActivity(limit = 50) {
    const { db } = await this.load();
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
      Object.assign(db, this.seed());
    });
  }
}
