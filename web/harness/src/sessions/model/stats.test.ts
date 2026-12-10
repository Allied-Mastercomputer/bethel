import { describe, expect, it } from "vitest";
import type { Turn } from "./fold";
import { activityOf } from "./stats";

const turn = (patch: Partial<Turn>): Turn => ({
  seq: 1,
  prompt: "go",
  parts: [],
  usage: null,
  end: { outcome: "done" },
  startedAt: "2026-12-09T10:00:00Z",
  endedAt: "2026-12-09T10:00:10Z",
  ...patch,
});
const usage = (output: number) => ({
  model: null,
  tokens: { input: 0, output, cache_read: 0, cache_write: 0 },
  costMicros: null,
});

describe("activityOf", () => {
  it("counts ended turns and tool steps, and the output speed over timed turns", () => {
    const activity = activityOf([
      turn({
        usage: usage(500),
        parts: [
          {
            kind: "tool",
            seq: 2,
            call: 1,
            name: "read",
            detail: "",
            output: "",
            outcome: "ok",
            result: "",
          },
        ],
      }),
      turn({ usage: usage(100), startedAt: null }),
      turn({ end: null }),
    ]);
    expect(activity).toEqual({ turns: 2, steps: 1, speed: 50 });
  });
});
