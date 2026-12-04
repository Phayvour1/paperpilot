import type { ActivityEntry, AutomationRule, DocumentRecord, IntegrationSettings } from "../types";

/**
 * Persistence boundary for one workspace. Routes get an instance from
 * getRepository(workspaceId); nothing can read across workspaces.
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

  /** Restore the workspace to its starting state. */
  reset(): Promise<void>;
}

export interface DatabaseShape {
  version: number;
  documents: DocumentRecord[];
  rules: AutomationRule[];
  integrations: IntegrationSettings;
  activity: ActivityEntry[];
}
