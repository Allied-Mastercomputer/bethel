import { describe, expect, it } from "vitest";
import type { SettingRow } from "../../../wire";
import { blocksOf, fromText, toText } from "./value";

const whole = { kind: "whole", min: 0, max: 9, unit: "times" } as const;

describe("fromText", () => {
  it("reads a number within its range", () => {
    expect(fromText(whole, " 5 ")).toEqual({ kind: "whole", number: 5 });
    expect(fromText(whole, "5.5")).toBe("whole");
    expect(fromText(whole, "ten")).toBe("number");
    expect(fromText(whole, "-1")).toBe("min");
    expect(fromText(whole, "10")).toBe("max");
  });

  it("takes an empty field as nothing set, but an empty list as a list", () => {
    expect(fromText(whole, " ")).toBeNull();
    expect(fromText({ kind: "text" }, "")).toBeNull();
    expect(fromText({ kind: "list" }, "")).toEqual({ kind: "list", items: [] });
  });

  it("reads a list one item a line, commas and all", () => {
    const value = { kind: "list", items: ["src/{a,b}/**", "docs"] } as const;
    expect(fromText({ kind: "list" }, `${toText({ ...value, items: [...value.items] })}\n\n`)).toEqual(value);
  });
});

describe("blocksOf", () => {
  it("keeps the settings of one block together", () => {
    const row = (key: string, block: string | null) => ({ key, block }) as SettingRow;
    const rows = [row("a", null), row("url", "search"), row("b", null), row("model", "search")];
    expect(blocksOf(rows).map((block) => block.map(({ key }) => key))).toEqual([["a"], ["url", "model"], ["b"]]);
  });
});
