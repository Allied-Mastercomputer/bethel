import { describe, expect, it } from "vitest";
import { liveEchoes } from "./echoes";

describe("liveEchoes", () => {
  it("drops an echo when its prompt event arrives after it, one event per echo", () => {
    const echoes = [
      { id: 1, text: "go", after: 1, failed: false },
      { id: 2, text: "go", after: 1, failed: false },
      { id: 3, text: "stop", after: 1, failed: true },
    ];
    const kept = liveEchoes(echoes, [
      { type: "prompt", text: "go" },
      { type: "prompt", text: "go" },
    ]);
    expect(kept.map((echo) => echo.id)).toEqual([2, 3]);
  });
});
