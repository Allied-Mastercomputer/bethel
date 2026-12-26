import type { SessionListParams } from "../wire";

/** A list's filter without its page: one cache entry holds every page of it. */
type Filter<T> = Omit<T, "cursor" | "limit">;

/**
 * The query keys of the harness's queries, by namespace; an app spreads them into its own. Keys nest, so
 * invalidating a prefix (`keys.session.lists()`) covers every query under it.
 */
export const keys = {
  system: {
    hello: () => ["system", "hello"] as const,
  },
  model: {
    all: () => ["model"] as const,
    layers: (workspace?: string) => ["model", "layers", workspace] as const,
    kinds: () => ["model", "kinds"] as const,
    runners: (workspace?: string) => ["model", "runners", workspace] as const,
    models: (runner: string, workspace?: string) => ["model", "models", runner, workspace] as const,
    profiles: (workspace?: string) => ["model", "profiles", workspace] as const,
    explain: (profile?: string, workspace?: string) => ["model", "explain", profile, workspace] as const,
  },
  settings: {
    all: () => ["settings"] as const,
    view: (workspace?: string) => ["settings", "view", workspace] as const,
  },
  project: {
    all: () => ["project"] as const,
    list: () => ["project", "list"] as const,
    reviews: () => ["project", "review"] as const,
    review: (project: string) => ["project", "review", project] as const,
  },
  run: {
    all: () => ["run"] as const,
    list: (workspace: string) => ["run", "list", workspace] as const,
  },
  search: {
    all: () => ["search"] as const,
    query: (workspace: string, query: string, kinds: readonly string[]) => ["search", workspace, query, kinds] as const,
  },
  session: {
    all: () => ["session"] as const,
    lists: () => ["session", "list"] as const,
    list: (filter: Filter<SessionListParams> = {}) => ["session", "list", filter] as const,
    history: (session: string) => ["session", "history", session] as const,
    commands: (session: string) => ["session", "commands", session] as const,
  },
};
