import type { SessionRow } from "../../wire";
import { describe, expect, it } from "vitest";
import { groupSessions } from "./groups";

function row(id: string, workspace: string | null, updated: string, pinned = false): SessionRow {
  return {
    info: { id, title: id, state: "idle", model: null },
    workspace,
    pinned,
    updated,
    waiting: null,
    unread: false,
    settings: { model: null, effort: null, mode: null },
    usage: { tokens: { input: 0, output: 0, cache_read: 0, cache_write: 0 }, cost_micros: null },
  };
}

describe("groupSessions", () => {
  it("puts pinned sessions first, then workspaces by their latest change", () => {
    const groups = groupSessions([
      row("a", "rain-city", "2026-12-01T00:00:00Z"),
      row("b", null, "2026-12-03T00:00:00Z"),
      row("c", "rain-city", "2026-12-04T00:00:00Z"),
      row("d", "old-town", "2026-12-02T00:00:00Z", true),
    ]);
    expect(groups.map((group) => [group.key, group.rows.map((r) => r.info.id)])).toEqual([
      ["pinned", ["d"]],
      ["rain-city", ["c", "a"]],
      ["library", ["b"]],
    ]);
  });

  it("has no pinned group without pinned sessions", () => {
    expect(groupSessions([row("a", null, "2026-12-01T00:00:00Z")]).map((g) => g.kind)).toEqual([
      "library",
    ]);
  });
});
