import type { Workspace } from "../../../harness/harness-context";
import type { SessionRow } from "../../../wire";

/** How many sessions a group shows at first, and how many more each "Show more" adds. */
export const STEP = 5;
/** How far down a group a session that wants attention is raised from. */
export const SCAN = 50;

/** What a session's row signals, the most pressing first: an answer waiting, a turn running, an unread result. */
export type RowStatus = "waiting" | "running" | "unread";

/** The status dot of a session; null when it signals nothing. */
export function rowStatus(row: SessionRow): RowStatus | null {
  if (row.waiting !== null || row.info.state === "waiting") {
    return "waiting";
  }
  if (row.info.state === "running") {
    return "running";
  }
  return row.unread ? "unread" : null;
}

/** A group of the sidebar's tree: one book's sessions, or the library chats (sessions over no one book). */
export interface TreeGroup {
  readonly key: string;
  readonly kind: "book" | "library";
  /** The book's display name; empty for the library group. */
  readonly name: string;
  readonly rows: readonly SessionRow[];
}

const order = (a: SessionRow, b: SessionRow) =>
  Number(b.pinned) - Number(a.pinned) || Date.parse(b.updated) - Date.parse(a.updated);

/**
 * The tree's groups: every book of the library in its order (books the library has not listed yet follow, named by
 * id), then the library chats. Inside a group pinned sessions lead, then the latest updated.
 */
export function treeGroups(
  rows: readonly SessionRow[],
  books: readonly Workspace[],
): readonly TreeGroup[] {
  const byBook = new Map<string, SessionRow[]>();
  const library: SessionRow[] = [];
  for (const row of rows) {
    if (row.workspace === null) {
      library.push(row);
    } else {
      byBook.set(row.workspace, [...(byBook.get(row.workspace) ?? []), row]);
    }
  }
  const named = new Map(books.map((book) => [book.id, book.name]));
  const ids = [
    ...books.map((book) => book.id),
    ...[...byBook.keys()].filter((id) => !named.has(id)),
  ];
  return [
    ...ids.map((id): TreeGroup => ({
      key: id,
      kind: "book",
      name: named.get(id) ?? id,
      rows: [...(byBook.get(id) ?? [])].sort(order),
    })),
    { key: "", kind: "library", name: "", rows: [...library].sort(order) },
  ];
}

/** The rows a group shows: the first `shown`, plus any session among the first 50 that signals something or is open. */
export interface Watermarked {
  readonly rows: readonly SessionRow[];
  /** How many rows stay hidden ("Show more" while above 0). */
  readonly hidden: number;
}

/** The rows of a group under its watermark. */
export function watermark(
  rows: readonly SessionRow[],
  shown: number,
  open: string | null,
): Watermarked {
  const visible = rows.filter(
    (row, index) =>
      index < shown || (index < SCAN && (rowStatus(row) !== null || row.info.id === open)),
  );
  return { rows: visible, hidden: rows.length - visible.length };
}
