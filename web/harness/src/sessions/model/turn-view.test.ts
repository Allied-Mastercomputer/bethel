import { describe, expect, it } from "vitest";
import { changedFile, diffTexts, turnTime, workOf } from "./turn-view";

const rows = [
  { change: "context", old: 1, new: 1, text: "one" },
  { change: "removed", old: 2, new: null, text: "two" },
  { change: "added", old: null, new: 2, text: "2" },
  { change: "added", old: null, new: 3, text: "3" },
] as const;

describe("workOf", () => {
  const approval = { kind: "approval", seq: 2, call: 7, name: "write", detail: "a.md", reason: null, allowed: true } as const;
  const tool = { kind: "tool", seq: 3, call: 7, name: "write", detail: "a.md", output: "", outcome: "ok", result: "" } as const;

  it("shows an approval only until its call runs", () => {
    expect(workOf([approval]).calls).toEqual([approval]);
    expect(workOf([approval, tool]).calls).toEqual([tool]);
  });

  it("joins the thinking of a group", () => {
    const thinking = [
      { kind: "thinking", seq: 1, text: "First.\n" },
      { kind: "thinking", seq: 4, text: "Then." },
    ] as const;
    expect(workOf(thinking).thinking).toBe("First.\n\nThen.");
  });
});

describe("a diff", () => {
  it("counts its lines", () => {
    expect(changedFile({ kind: "diff", seq: 1, call: null, path: "a.md", lines: rows })).toEqual({
      path: "a.md",
      added: 2,
      removed: 1,
    });
  });

  it("gives both versions of the passage", () => {
    expect(diffTexts(rows)).toEqual({ before: "one\ntwo", after: "one\n2\n3" });
  });
});

describe("turnTime", () => {
  it("is unknown until the turn has both times", () => {
    expect(turnTime({ startedAt: "2026-01-01T00:00:00Z", endedAt: null })).toBeNull();
    expect(turnTime({ startedAt: "2026-01-01T00:00:00Z", endedAt: "2026-01-01T00:00:42Z" })).toBe(42_000);
  });
});
