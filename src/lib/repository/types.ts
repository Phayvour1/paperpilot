import type { ActivityEntry, AutomationRule, DocumentRecord, IntegrationSettings } from "../types";

/**
 * Persistence boundary. The app only talks to this interface, so swapping the bundled
 * JSON-file store for Postgres / Turso / DynamoDB is a single new class.
 */
export interface Repository {
  listDocuments(): Promise<DocumentRecord[]>;
  getDocument(id: string): Promise<DocumentRecord | null>;
  createDocuments(docs: DocumentRecord[]): Promise<void>;
  updateDocument(id: string, update: (doc: DocumentRecord) => DocumentRecord): Promise<DocumentRecord | null>;
  deleteDocument(id: string): Promise<boolean>;

  listRules(): Promise<AutomationRule[]>;
  saveRule(rule: AutomationRule): Promise<AutomationRule>;
  deleteRule(id: string): Promise<boolean>;

  getIntegrations(): Promise<IntegrationSettings>;
  saveIntegrations(settings: IntegrationSettings): Promise<IntegrationSettings>;

  listActivity(limit?: number): Promise<ActivityEntry[]>;
  addActivity(entry: Omit<ActivityEntry, "id" | "at">): Promise<ActivityEntry>;

  /** Restore the seeded demo state. */
  reset(): Promise<void>;
}

export interface DatabaseShape {
  version: number;
  documents: DocumentRecord[];
  rules: AutomationRule[];
  integrations: IntegrationSettings;
  activity: ActivityEntry[];
}
