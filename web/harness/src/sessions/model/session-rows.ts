import type { SessionRow } from "../../wire";

/** How many sessions the sidebar shows at first, and how many each "Show more" adds. */
export const STEP = 5;
/** How far down the list a session that wants attention is raised from. */
export const SCAN = 50;

/** What a session signals, the most pressing first: an answer awaited, a turn under way, a result not seen. */
export type RowStatus = "waiting" | "running" | "unread";

/** What a session signals; null when nothing. */
export function rowStatus(row: SessionRow): RowStatus | null {
  if (row.waiting !== null || row.info.state === "waiting") {
    return "waiting";
  }
  if (row.info.state === "running") {
    return "running";
  }
  return row.unread ? "unread" : null;
}

/** The sessions in reading order: pinned first, then the latest changed. */
export const inOrder = (rows: readonly SessionRow[]): readonly SessionRow[] =>
  rows.toSorted((a, b) => Number(b.pinned) - Number(a.pinned) || Date.parse(b.updated) - Date.parse(a.updated));

/** The rows shown and how many stay hidden. */
export interface Cut {
  readonly rows: readonly SessionRow[];
  readonly hidden: number;
}

/** The first `shown` rows, and any of the first `SCAN` that signals something or is open. */
export function cutRows(rows: readonly SessionRow[], shown: number, open: string | null): Cut {
  const kept = rows.filter(
    (row, index) => index < shown || (index < SCAN && (rowStatus(row) !== null || row.info.id === open)),
  );
  return { rows: kept, hidden: rows.length - kept.length };
}
