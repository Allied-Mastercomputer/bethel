import { describe, expect, it } from "vitest";
import { followTail } from "./follow-tail";

describe("followTail", () => {
  it("leaves following only on a reading gesture and comes back at the bottom", () => {
    expect(followTail("following", { type: "left" })).toBe("reading");
    expect(followTail("reading", { type: "bottom" })).toBe("following");
  });

  it("travels to the tail on a jump without falling back to reading on the way", () => {
    const jumping = followTail("reading", { type: "jump" });
    expect(jumping).toBe("jumping");
    expect(followTail(jumping, { type: "left" })).toBe("jumping");
    expect(followTail(jumping, { type: "bottom" })).toBe("following");
  });
});
