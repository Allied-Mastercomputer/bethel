import { describe, expect, it } from "vitest";
import { commandAt, complete } from "./slash-command";

describe("commandAt", () => {
  it("finds a slash command only at the start", () => {
    expect(commandAt("/rev", 4)).toBe("rev");
    expect(commandAt("/", 1)).toBe("");
    expect(commandAt("go /rev", 7)).toBeNull();
    expect(commandAt("/rev page", 9)).toBeNull();
  });
});

describe("complete", () => {
  it("writes the command out and keeps what follows it", () => {
    expect(complete("/rev", "rev", "review")).toBe("/review ");
    expect(complete("/re page", "re", "review")).toBe("/review  page");
  });
});
