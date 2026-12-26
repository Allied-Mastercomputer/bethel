import { describe, expect, it } from "vitest";
import type { SessionRow } from "../../wire";
import { cutRows, inOrder, rowStatus } from "./session-rows";

function row(id: string, patch: Partial<SessionRow> = {}, minute = 0): SessionRow {
  return {
    info: { id, title: id, state: "idle", model: null },
    workspace: "handbook",
    pinned: false,
    archived: false,
    forked: null,
    updated: `2026-12-09T10:${String(minute).padStart(2, "0")}:00Z`,
    waiting: null,
    unread: false,
    settings: { model: null, effort: null, mode: null },
    usage: { tokens: { input: 0, output: 0, cache_read: 0, cache_write: 0 }, cost_micros: null },
    ...patch,
  };
}
const ids = (rows: readonly SessionRow[]) => rows.map(({ info }) => info.id);

describe("rowStatus", () => {
  it("ranks an awaited answer over a turn under way over an unseen result", () => {
    expect(rowStatus(row("a", { waiting: "approval", unread: true }))).toBe("waiting");
    expect(rowStatus(row("b", { info: { id: "b", title: "b", state: "running", model: null } }))).toBe("running");
    expect(rowStatus(row("c", { unread: true }))).toBe("unread");
    expect(rowStatus(row("d"))).toBeNull();
  });
});

describe("inOrder", () => {
  it("puts pinned sessions first, then the latest changed", () => {
    expect(ids(inOrder([row("old", {}, 1), row("new", {}, 9), row("pinned", { pinned: true })]))).toEqual([
      "pinned",
      "new",
      "old",
    ]);
  });
});

describe("cutRows", () => {
  const rows = Array.from({ length: 60 }, (_, index) => row(`s${String(index)}`));

  it("shows the first ones and counts the rest", () => {
    expect(cutRows(rows, 5, null)).toMatchObject({ hidden: 55 });
  });

  it("raises a session that signals something or is open, keeping the order", () => {
    const marked = rows.map((r, index) => (index === 20 || index === 55 ? { ...r, unread: true } : r));
    expect(ids(cutRows(marked, 5, "s30").rows)).toEqual(["s0", "s1", "s2", "s3", "s4", "s20", "s30"]);
  });
});
