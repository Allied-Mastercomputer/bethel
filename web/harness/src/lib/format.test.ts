import { describe, expect, it } from "vitest";
import {
  formatAgo,
  formatCost,
  formatCount,
  formatDuration,
  formatTokens,
  proseLength,
} from "./format";

describe("format", () => {
  it("groups counts and shortens tokens", () => {
    expect(formatCount(18_400, "en")).toBe("18,400");
    expect(formatTokens(18_400, "en")).toBe("18.4K");
  });

  it("shows cost in dollars, with more digits when small", () => {
    expect(formatCost(61_000, "en")).toBe("$0.06");
    expect(formatCost(2_100, "en")).toBe("$0.0021");
  });

  it("says how long ago", () => {
    const now = new Date("2026-12-09T22:00:00+07:00");
    expect(formatAgo("2026-12-09T19:00:00+07:00", "en", now)).toBe("3 hours ago");
    expect(formatAgo("2026-12-08T21:40:00+07:00", "en", now)).toBe("yesterday");
  });

  it("counts CJK prose without white space", () => {
    expect(proseLength("雨夜，\n城门未关。")).toBe(8);
  });
});

describe("formatDuration", () => {
  it("writes whole seconds, minutes and hours without leading zeros", () => {
    expect(formatDuration(999)).toBe("0s");
    expect(formatDuration(45_000)).toBe("45s");
    expect(formatDuration(80_000)).toBe("1m 20s");
    expect(formatDuration(3_720_000)).toBe("1h 2m");
  });
});
