import type { SessionRow } from "../../../wire";
import { describe, expect, it } from "vitest";
import { rowStatus, treeGroups, watermark } from "./watermark";

function row(id: string, patch: Partial<SessionRow> = {}, minute = 0): SessionRow {
  return {
    info: { id, title: id, state: "idle", model: null },
    workspace: "rain-city",
    pinned: false,
    updated: `2026-12-09T10:${String(minute).padStart(2, "0")}:00Z`,
    waiting: null,
    unread: false,
    settings: { model: null, effort: null, mode: null },
    usage: { tokens: { input: 0, output: 0, cache_read: 0, cache_write: 0 }, cost_micros: null },
    ...patch,
  };
}

describe("rowStatus", () => {
  it("ranks a waiting answer over a running turn over an unread result", () => {
    expect(rowStatus(row("a", { waiting: "approval", unread: true }))).toBe("waiting");
    expect(
      rowStatus(row("b", { info: { id: "b", title: "b", state: "running", model: null } })),
    ).toBe("running");
    expect(rowStatus(row("c", { unread: true }))).toBe("unread");
    expect(rowStatus(row("d"))).toBeNull();
  });
});

describe("treeGroups", () => {
  it("lists every library book, unknown books after, then the library chats, pinned first in each", () => {
    const groups = treeGroups(
      [
        row("old", {}, 1),
        row("new", {}, 9),
        row("pinned", { pinned: true }, 0),
        row("lib", { workspace: null }),
        row("ghost", { workspace: "ghost-book" }),
      ],
      [
        { id: "ember", name: "烬宫" },
        { id: "rain-city", name: "雨城" },
      ],
    );
    expect(groups.map((group) => group.name)).toEqual(["烬宫", "雨城", "ghost-book", ""]);
    expect(groups[1]?.rows.map((r) => r.info.id)).toEqual(["pinned", "new", "old"]);
    expect(groups[3]?.rows.map((r) => r.info.id)).toEqual(["lib"]);
  });
});

describe("watermark", () => {
  const rows = Array.from({ length: 60 }, (_, index) => row(`s${String(index)}`));

  it("shows the first five and counts the rest", () => {
    const shown = watermark(rows, 5, null);
    expect(shown.rows).toHaveLength(5);
    expect(shown.hidden).toBe(55);
  });

  it("raises a session that signals something or is open from the first fifty, keeping the order", () => {
    const marked = rows.map((r, index) =>
      index === 20
        ? { ...r, unread: true }
        : index === 55
          ? { ...r, waiting: "question" as const }
          : r,
    );
    const shown = watermark(marked, 5, "s30");
    expect(shown.rows.map((r) => r.info.id)).toEqual(["s0", "s1", "s2", "s3", "s4", "s20", "s30"]);
    expect(shown.hidden).toBe(53);
  });
});
