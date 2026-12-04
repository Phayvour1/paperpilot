import "server-only";
import { buildEmptyWorkspace, buildSeed } from "../samples/seed";
import { workspaceStore } from "./stores";
import type { Repository } from "./types";
import { WorkspaceRepository } from "./workspace-repository";

const globalForRepo = globalThis as unknown as { __ppRepos?: Map<string, Repository> };
const repos = (globalForRepo.__ppRepos ??= new Map());

export const isSampleWorkspace = (workspace: string) => workspace.startsWith("sample-");

/** The repository for one workspace. Sample workspaces start seeded; real ones start empty. */
export function getRepository(workspace: string): Repository {
  let repo = repos.get(workspace);
  if (!repo) {
    repo = new WorkspaceRepository(workspace, workspaceStore(), isSampleWorkspace(workspace) ? buildSeed : buildEmptyWorkspace);
    repos.set(workspace, repo);
  }
  return repo;
}

export type { Repository } from "./types";
