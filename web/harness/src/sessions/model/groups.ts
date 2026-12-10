import type { SessionRow } from "../../wire";

/** A heading of the session list and its sessions, latest changed first. */
export interface SessionGroup {
  /** `pinned`, `library` (sessions over no one book), or a book id. */
  readonly key: string;
  readonly kind: "pinned" | "library" | "book";
  readonly rows: readonly SessionRow[];
}

const latestFirst = (a: SessionRow, b: SessionRow) => Date.parse(b.updated) - Date.parse(a.updated);

/**
 * Groups sessions for the list: pinned ones first, then one group per workspace (a book, or the library), the group
 * with the latest change first.
 */
export function groupSessions(rows: readonly SessionRow[]): readonly SessionGroup[] {
  const pinned = rows.filter((row) => row.pinned).sort(latestFirst);
  const byWorkspace = new Map<string, SessionRow[]>();
  for (const row of rows.filter((row) => !row.pinned)) {
    const key = row.workspace ?? "";
    byWorkspace.set(key, [...(byWorkspace.get(key) ?? []), row]);
  }
  const latest = (group: readonly SessionRow[]) =>
    Math.max(...group.map((row) => Date.parse(row.updated)));
  const workspaces = [...byWorkspace.entries()]
    .sort(([, a], [, b]) => latest(b) - latest(a))
    .map(([key, group]): SessionGroup => ({
      key: key === "" ? "library" : key,
      kind: key === "" ? "library" : "book",
      rows: group.sort(latestFirst),
    }));
  return pinned.length > 0
    ? [{ key: "pinned", kind: "pinned", rows: pinned }, ...workspaces]
    : workspaces;
}
