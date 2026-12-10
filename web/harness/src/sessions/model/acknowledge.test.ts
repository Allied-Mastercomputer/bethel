import { describe, expect, it } from "vitest";
import { shouldAcknowledge } from "./acknowledge";

describe("shouldAcknowledge", () => {
  it("marks read only an unread session shown in a visible, focused page", () => {
    expect(shouldAcknowledge(true, true, true)).toBe(true);
    expect(shouldAcknowledge(true, false, true)).toBe(false);
    expect(shouldAcknowledge(true, true, false)).toBe(false);
    expect(shouldAcknowledge(false, true, true)).toBe(false);
  });
});
