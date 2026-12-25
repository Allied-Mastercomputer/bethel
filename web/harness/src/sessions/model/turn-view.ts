import type { DiffRow } from "../../wire";
import type { Part, Turn } from "./fold";
import type { ProcessPart } from "./process";

type PartOf<K extends Part["kind"]> = Extract<Part, { kind: K }>;

/** The work of one group as the answer shows it: the thinking, the calls, the open requests and the files changed. */
export interface Work {
  readonly thinking: string;
  readonly calls: readonly (PartOf<"tool"> | PartOf<"approval">)[];
  readonly questions: readonly PartOf<"question">[];
  readonly diffs: readonly PartOf<"diff">[];
}

/** Sorts a group's parts for the view; an approval shows only while no call has followed it. */
export function workOf(parts: readonly ProcessPart[]): Work {
  const ran = new Set(parts.flatMap((part) => (part.kind === "tool" ? [part.call] : [])));
  return {
    thinking: parts
      .flatMap((part) => (part.kind === "thinking" ? [part.text.trim()] : []))
      .join("\n\n"),
    calls: parts.flatMap((part) =>
      part.kind === "tool" || (part.kind === "approval" && !ran.has(part.call)) ? [part] : [],
    ),
    questions: parts.flatMap((part) => (part.kind === "question" ? [part] : [])),
    diffs: parts.flatMap((part) => (part.kind === "diff" ? [part] : [])),
  };
}

const count = (rows: readonly DiffRow[], change: DiffRow["change"]) => rows.filter((row) => row.change === change).length;

/** A file change as one line of a change summary. */
export const changedFile = ({ path, lines }: PartOf<"diff">) => ({
  path,
  added: count(lines, "added"),
  removed: count(lines, "removed"),
});

/** The two versions of a changed passage, from the rows of its diff. */
export function diffTexts(rows: readonly DiffRow[]): { readonly before: string; readonly after: string } {
  const side = (left: DiffRow["change"]) =>
    rows
      .filter((row) => row.change === "context" || row.change === left)
      .map((row) => row.text)
      .join("\n");
  return { before: side("removed"), after: side("added") };
}

/** How long a turn took, in milliseconds; null while its times are not known. */
export function turnTime({ startedAt, endedAt }: Pick<Turn, "startedAt" | "endedAt">): number | null {
  const time = Date.parse(endedAt ?? "") - Date.parse(startedAt ?? "");
  return Number.isNaN(time) ? null : time;
}

/** The agent's words of a turn, for copying. */
export const answerOf = (turn: Turn): string =>
  turn.parts.flatMap((part) => (part.kind === "text" ? [part.text] : [])).join("\n\n");
