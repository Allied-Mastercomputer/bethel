import { streamFixtures } from "../../../fixtures/index";
import { describe, expect, it } from "vitest";
import { fold, followed, type Turn } from "./fold";
import { groupTitle, processRoots, wholeTurnFoldable, type Root, type TitleWords } from "./process";
import { categoryOf, type Category } from "./tool-categories";

const done: Record<Category, string> = {
  read: "read files",
  readImage: "viewed images",
  search: "searched the book",
  write: "wrote files",
  edit: "edited files",
  commands: "ran commands",
  code: "ran code",
  webSearch: "searched the web",
  webFetch: "fetched pages",
  subagents: "ran subagents",
  plan: "updated the plan",
  questions: "asked questions",
  chapters: "read chapters",
  knowledge: "read the setting",
  checks: "ran checks",
  revise: "revised chapters",
  runs: "started runs",
  notes: "took notes",
  inbox: "answered the inbox",
  tools: "used tools",
};
const words: TitleWords = {
  phrase: (category, tense) => (tense === "done" ? done[category] : `doing ${category}`),
  and: "and",
  etc: "etc.",
  analysisDone: "Analysis completed",
  analyzing: "Analyzing the request",
  thinkingNext: ", thinking about the next step",
};

function turn(parts: Turn["parts"], ended = true): Turn {
  return {
    seq: 1,
    prompt: "go",
    parts,
    usage: null,
    end: ended ? { outcome: "done" } : null,
    startedAt: null,
    endedAt: null,
  };
}
const tool = (seq: number, call: number, name: string, outcome: "ok" | "failed" | null = "ok") =>
  ({ kind: "tool", seq, call, name, detail: "", output: "", outcome, result: "" }) as const;
const kinds = (roots: readonly Root[]) => roots.map((root) => root.kind);

describe("categoryOf", () => {
  it("takes exact names first, then the prefix and suffix rules, then plain tools", () => {
    expect(categoryOf("grep")).toBe("search");
    expect(categoryOf("chapter")).toBe("chapters");
    expect(categoryOf("db_inspect")).toBe("search");
    expect(categoryOf("terminal_open")).toBe("commands");
    expect(categoryOf("subagent_spawn")).toBe("subagents");
    expect(categoryOf("mystery")).toBe("tools");
  });
});

describe("processRoots", () => {
  it("splits a reasoning group from its reply: G[thought] → reply → G[tool]", () => {
    const roots = processRoots(
      turn([
        { kind: "thinking", seq: 2, text: "plan" },
        { kind: "text", seq: 3, text: "answer" },
        tool(4, 1, "read"),
      ]),
    );
    expect(kinds(roots)).toEqual(["group", "reply", "group"]);
  });

  it("keeps read → bash → subagent in one group and a failed call inside it", () => {
    const roots = processRoots(
      turn([tool(2, 1, "read"), tool(3, 2, "bash", "failed"), tool(4, 3, "subagent")]),
    );
    expect(kinds(roots)).toEqual(["group"]);
  });

  it("lets blank text and reasoning neither join nor split", () => {
    const roots = processRoots(
      turn([tool(2, 1, "read"), { kind: "text", seq: 3, text: "  " }, tool(4, 2, "grep")]),
    );
    expect(kinds(roots)).toEqual(["group"]);
    expect(roots[0]?.kind === "group" && roots[0].counts).toEqual([
      ["read", 1],
      ["search", 1],
    ]);
  });

  it("keeps a running turn's last group open with its live category", () => {
    const [root] = processRoots(turn([tool(2, 1, "chapter", null)], false));
    expect(root).toMatchObject({ kind: "group", closed: false, live: "chapters" });
  });

  it("lays the failed fixture turn out as two groups around its intermediate reply", () => {
    const failed = streamFixtures["harness/session/follow"].scripts.find(
      (script) => script.name === "failed",
    );
    const state = followed((failed?.items ?? []).map((item) => item.value));
    const [only] = fold(state?.events ?? []).turns;
    if (only === undefined) {
      throw new Error("the fixture has no turn");
    }
    const roots = processRoots(only);
    expect(kinds(roots)).toEqual(["group", "reply", "group"]);
    expect(wholeTurnFoldable(only, roots)).toBe(false);
  });
});

describe("groupTitle", () => {
  const closed = (
    counts: readonly (readonly [Category, number])[],
  ): Extract<Root, { kind: "group" }> => ({
    kind: "group",
    key: 1,
    parts: [],
    counts,
    live: null,
    closed: true,
  });

  it("names the top categories by count, ties in first order", () => {
    expect(
      groupTitle(
        closed([
          ["read", 1],
          ["search", 2],
        ]),
        words,
      ),
    ).toBe("Searched the book and read files");
    expect(
      groupTitle(
        closed([
          ["read", 1],
          ["search", 1],
          ["edit", 1],
        ]),
        words,
      ),
    ).toBe("Read files, searched the book and edited files");
    expect(
      groupTitle(
        closed([
          ["read", 1],
          ["search", 1],
          ["edit", 1],
          ["commands", 1],
        ]),
        words,
      ),
    ).toBe("Read files, searched the book, edited files, etc.");
    expect(groupTitle(closed([]), words)).toBe("Analysis completed");
  });

  it("titles a running group by its live call, or by the work so far", () => {
    const running = { ...closed([["read", 2]]), closed: false };
    expect(groupTitle({ ...running, live: "search" }, words)).toBe("Doing search");
    expect(groupTitle(running, words)).toBe("Read files, thinking about the next step");
    expect(groupTitle({ ...running, counts: [] }, words)).toBe("Analyzing the request");
  });
});
