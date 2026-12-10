import { describe, expect, it } from "vitest";
import type { Turn } from "./fold";
import { pendingRequests } from "./pending";

const turn = (parts: Turn["parts"]): Turn => ({
  seq: 1,
  prompt: "go",
  parts,
  usage: null,
  end: null,
  startedAt: null,
  endedAt: null,
});

describe("pendingRequests", () => {
  it("keeps the open approvals and questions in order and drops the answered ones", () => {
    const pending = pendingRequests([
      turn([
        { kind: "question", seq: 2, id: 4, text: "a?", options: [], answer: "b" },
        {
          kind: "approval",
          seq: 3,
          call: 2,
          name: "change",
          detail: "d",
          reason: null,
          allowed: null,
        },
        { kind: "question", seq: 4, id: 5, text: "c?", options: ["x"], answer: null },
      ]),
    ]);
    expect(pending.map((request) => request.key)).toEqual(["approval:2", "question:5"]);
  });
});
