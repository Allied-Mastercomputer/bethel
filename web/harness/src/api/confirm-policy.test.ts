import { METHODS } from "../gen/methods.ts";
import type { MethodName } from "../wire";
import { describe, expect, it } from "vitest";
import { needsConfirm, SENDING_IS_CONFIRM } from "./confirm-policy";

describe("needsConfirm", () => {
  it("asks for every command that spends or loses work, except the exempt", () => {
    for (const [name, entry] of Object.entries(METHODS) as [MethodName, { risk?: string }][]) {
      const risky = entry.risk === "spends" || entry.risk === "destructive";
      const exempt = (SENDING_IS_CONFIRM as readonly string[]).includes(name);
      expect(needsConfirm(METHODS, name), name).toBe(risky && !exempt);
    }
  });

  it("exempts only commands that spend", () => {
    for (const name of SENDING_IS_CONFIRM) {
      expect(METHODS[name].risk).toBe("spends");
    }
  });
});
