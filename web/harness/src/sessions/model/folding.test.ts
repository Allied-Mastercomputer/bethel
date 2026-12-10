import { describe, expect, it } from "vitest";
import { groupView, startsFolded, visibleRoots } from "./folding";
import type { Root } from "./process";

const reply = (key: number): Root => ({
  kind: "reply",
  key,
  part: { kind: "text", seq: key, text: String(key) },
});
const group = (key: number): Root => ({
  kind: "group",
  key,
  parts: [],
  counts: [],
  live: null,
  closed: true,
});

describe("folding", () => {
  it("follows the work-details table", () => {
    expect(groupView("compact", true)).toEqual({
      header: "summary",
      body: "collapsed",
      preview: false,
    });
    expect(groupView("standard", true).header).toBe("detail");
    expect(groupView("standard", false).header).toBe("summary");
    expect(groupView("detailed", true)).toEqual({
      header: "hidden",
      body: "uncapped",
      preview: true,
    });
    expect(groupView("detailed", false).body).toBe("collapsed");
    expect(groupView("verbose", false)).toEqual({
      header: "hidden",
      body: "uncapped",
      preview: true,
    });
  });

  it("folds a finished turn on completion, or after the next message, never in Verbose", () => {
    const turn = { foldable: true, followed: false };
    expect(startsFolded("standard", "completion", turn)).toBe(true);
    expect(startsFolded("standard", "next-message", turn)).toBe(false);
    expect(startsFolded("standard", "next-message", { ...turn, followed: true })).toBe(true);
    expect(startsFolded("verbose", "completion", turn)).toBe(false);
    expect(startsFolded("standard", "completion", { ...turn, foldable: false })).toBe(false);
  });

  it("keeps every reply, or the final one only, when a turn folds", () => {
    const roots = [group(1), reply(2), group(3), reply(4)];
    expect(visibleRoots(roots, false, "all")).toHaveLength(4);
    expect(visibleRoots(roots, true, "all").map((root) => root.key)).toEqual([2, 4]);
    expect(visibleRoots(roots, true, "final").map((root) => root.key)).toEqual([4]);
  });
});
