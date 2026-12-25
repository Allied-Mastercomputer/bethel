import type { SettingRow, SettingShape, SettingValue } from "../../../wire";

/** Why a text is not a value of a setting: not a number, not a whole one, or out of its range. */
export type ValueProblem = "number" | "whole" | "min" | "max";

/** A value as the text of the field that edits it: a list one item a line. */
export function toText(value: SettingValue | null): string {
  if (value === null) {
    return "";
  }
  switch (value.kind) {
    case "text":
      return value.text;
    case "flag":
      return String(value.on);
    case "whole":
    case "number":
      return String(value.number);
    case "list":
      return value.items.join("\n");
  }
}

/** What a field's text says: a value, null for an empty field (nothing is set), or why it is none. */
export function fromText(shape: SettingShape, text: string): SettingValue | null | ValueProblem {
  const written = text.trim();
  if (shape.kind === "list" || shape.kind === "some_of") {
    const items = text.split("\n").map((line) => line.trim());
    return { kind: "list", items: items.filter((line) => line !== "") };
  }
  if (written === "") {
    return null;
  }
  if (shape.kind !== "whole" && shape.kind !== "number") {
    return shape.kind === "flag" ? { kind: "flag", on: written === "true" } : { kind: "text", text: written };
  }
  const number = Number(written);
  if (!Number.isFinite(number)) {
    return "number";
  }
  if (shape.kind === "whole" && !Number.isInteger(number)) {
    return "whole";
  }
  if (shape.min !== null && number < shape.min) {
    return "min";
  }
  return shape.max !== null && number > shape.max ? "max" : { kind: shape.kind, number };
}

/** The settings of a group as they are shown: those of one block together, the others alone. */
export function blocksOf(settings: readonly SettingRow[]): readonly (readonly SettingRow[])[] {
  const blocks = new Map<string, SettingRow[]>();
  for (const setting of settings) {
    const name = setting.block === null ? `alone:${setting.key}` : `block:${setting.block}`;
    blocks.set(name, [...(blocks.get(name) ?? []), setting]);
  }
  return [...blocks.values()];
}
