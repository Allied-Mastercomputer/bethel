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
  session: {
    all: () => ["session"] as const,
    lists: () => ["session", "list"] as const,
    list: (filter: Filter<SessionListParams> = {}) => ["session", "list", filter] as const,
    history: (session: string) => ["session", "history", session] as const,
    choices: (session: string) => ["session", "choices", session] as const,
    commands: (session: string) => ["session", "commands", session] as const,
    usage: (session: string) => ["session", "usage", session] as const,
  },
};
