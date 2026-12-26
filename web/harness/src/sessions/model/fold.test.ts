import type { SessionEvent } from "../../wire";
import { streamFixtures } from "../../../fixtures/index";
import { describe, expect, it } from "vitest";
import { fold, followed } from "./fold";

const live = streamFixtures["harness/session/follow"].scripts.find((script) => script.name === "live");

describe("fold", () => {
  it("joins chunks and folds a tool's output and result into its card", () => {
    const events: SessionEvent[] = [
      { type: "prompt", text: "go" },
      { type: "text", text: "a" },
      { type: "text", text: "b" },
      { type: "tool_call", call: 1, name: "read", detail: "x" },
      { type: "tool_output", call: 1, text: "line 1" },
      { type: "tool_output", call: 1, text: "line 2" },
      { type: "tool_done", call: 1, outcome: "ok", text: "done" },
      { type: "turn_end", outcome: { outcome: "done" } },
    ];
    const { turns } = fold(events);
    expect(turns).toHaveLength(1);
    expect(turns[0]).toMatchObject({ seq: 1, prompt: "go", end: { outcome: "done" } });
    expect(turns[0]?.parts).toEqual([
      { kind: "text", seq: 2, text: "ab" },
      {
        kind: "tool",
        seq: 4,
        call: 1,
        name: "read",
        detail: "x",
        output: "line 1\nline 2",
        outcome: "ok",
        result: "done",
      },
    ]);
  });

  it("closes approvals and questions with their answers", () => {
    const { turns } = fold([
      { type: "prompt", text: "go" },
      { type: "approval", call: 2, name: "change", detail: "d", reason: null, always: true },
      { type: "question", id: 4, text: "q", options: ["a", "b"] },
      { type: "approved", call: 2, allow: false },
      { type: "answered", id: 4, text: "b" },
    ]);
    expect(turns[0]?.parts).toMatchObject([
      { kind: "approval", allowed: false },
      { kind: "question", answer: "b" },
    ]);
  });

  it("shows a retry from the moment the agent runs again", () => {
    const failed: SessionEvent[] = [
      { type: "prompt", text: "go on" },
      { type: "turn_end", outcome: { outcome: "failed", reason: "offline" } },
      { type: "state", state: "running" },
    ];
    expect(fold(failed).turns).toMatchObject([
      { prompt: "go on", end: { outcome: "failed" } },
      { seq: 3, prompt: null, parts: [], end: null },
    ]);
    const done = fold([...failed, { type: "text", text: "a" }, { type: "turn_end", outcome: { outcome: "done" } }]);
    expect(done.turns).toHaveLength(2);
    // a new prompt after a failed turn is no retry
    expect(fold([...failed, { type: "prompt", text: "again" }]).turns.map(({ prompt }) => prompt)).toEqual([
      "go on",
      "again",
    ]);
  });

  it("starts a new turn after an ended one and keeps what came before any prompt", () => {
    const { turns, state } = fold([
      { type: "notice", level: "info", text: "hello" },
      { type: "state", state: "running" },
      { type: "prompt", text: "one" },
      { type: "turn_end", outcome: { outcome: "cancelled" } },
      { type: "text", text: "late" },
    ]);
    expect(state).toBe("running");
    expect(turns.map((turn) => [turn.seq, turn.prompt])).toEqual([
      [0, null],
      [3, "one"],
      [5, null],
    ]);
  });
});

describe("followed", () => {
  it("replays the live fixture into one turn waiting for an approval, with a queue", () => {
    const items = (live?.items ?? []).map((item) => item.value);
    const session = followed(items);
    expect(session?.queue).toHaveLength(1);
    const transcript = fold(session?.events ?? [], session?.row.info);
    expect(transcript.state).toBe("waiting");
    const kinds = transcript.turns.flatMap((turn) => turn.parts.map((part) => part.kind));
    expect(kinds).toEqual(["thinking", "tool", "notice", "notice", "notice", "notice", "notice", "text", "diff", "question", "approval"]);
  });

  it("starts over at a later snapshot", () => {
    const items = (live?.items ?? []).map((item) => item.value);
    const again = followed([...items, ...items.slice(0, 1)]);
    expect(again?.events).toEqual(followed(items.slice(0, 1))?.events);
  });
});
