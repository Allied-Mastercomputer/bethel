import { describe, expect, it } from "vitest";
import { complete, triggerAt } from "./trigger";

describe("triggerAt", () => {
  it("finds a slash command only at the start", () => {
    expect(triggerAt("/rev", 4)).toEqual({ kind: "command", query: "rev", start: 0, end: 4 });
    expect(triggerAt("go /rev", 7)).toBeNull();
  });

  it("finds a mention after a space or at the start, in CJK too", () => {
    expect(triggerAt("看 @师", 4)).toEqual({ kind: "mention", query: "师", start: 2, end: 4 });
    expect(triggerAt("@12", 3)).toEqual({ kind: "mention", query: "12", start: 0, end: 3 });
    expect(triggerAt("mail@x", 6)).toBeNull();
  });
});

describe("complete", () => {
  it("replaces the trigger and puts the caret after the inserted text", () => {
    const trigger = { kind: "mention", query: "师", start: 2, end: 4 } as const;
    expect(complete("看 @师 好", trigger, "@师父")).toEqual({ text: "看 @师父  好", caret: 6 });
  });
});
