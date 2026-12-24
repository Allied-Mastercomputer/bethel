import { describe, expect, it } from "vitest";
import { firstTitle } from "./first-title";

describe("firstTitle", () => {
  it("is the first line of the message", () => {
    expect(firstTitle("  Tighten section 12\nand then section 13")).toBe("Tighten section 12");
  });

  it("is cut at a word, or inside a text without spaces", () => {
    const words = firstTitle("Read every page of the guide and tell me which ones repeat what another page says");
    expect(words).toBe("Read every page of the guide and tell me which ones repeat…");
    expect([...firstTitle("灯".repeat(80))]).toHaveLength(60);
  });
});
