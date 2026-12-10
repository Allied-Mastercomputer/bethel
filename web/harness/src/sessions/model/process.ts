import type { Part, Turn } from "./fold";
import { categoryOf, type Category } from "./tool-categories";

/** A part that joins a process group: reasoning and tool work (a call, the change it made, its approval, its question). */
export type ProcessPart = Extract<
  Part,
  { kind: "thinking" | "tool" | "diff" | "approval" | "question" }
>;

/** One root of a turn as the transcript lays it out. */
export type Root =
  | {
      readonly kind: "group";
      /** The session place of the group's first part; stable while the group grows. */
      readonly key: number;
      readonly parts: readonly ProcessPart[];
      /** Distinct calls (tool calls and approvals) per category, in the order each category first appeared. */
      readonly counts: readonly (readonly [Category, number])[];
      /** The category of the call still running, if any. */
      readonly live: Category | null;
      /** A separator follows it or its turn ended. */
      readonly closed: boolean;
    }
  | { readonly kind: "reply"; readonly key: number; readonly part: Extract<Part, { kind: "text" }> }
  | {
      readonly kind: "notice";
      readonly key: number;
      readonly part: Extract<Part, { kind: "notice" }>;
    };

const blank = (text: string) => text.trim() === "";

function isProcess(part: Part): part is ProcessPart {
  return (
    part.kind === "thinking" ||
    part.kind === "tool" ||
    part.kind === "diff" ||
    part.kind === "approval" ||
    part.kind === "question"
  );
}

function group(parts: ProcessPart[], closed: boolean): Root {
  const counts = new Map<Category, Set<number>>();
  let live: Category | null = null;
  for (const part of parts) {
    if (part.kind === "tool" || part.kind === "approval") {
      const category = categoryOf(part.name);
      counts.set(category, (counts.get(category) ?? new Set()).add(part.call));
      const running = part.kind === "tool" ? part.outcome === null : part.allowed === null;
      if (running && !closed) {
        live = category;
      }
    } else if (part.kind === "question") {
      // Questions count by their id, apart from call ids.
      counts.set("questions", (counts.get("questions") ?? new Set()).add(-part.id));
      if (part.answer === null && !closed) {
        live = "questions";
      }
    }
  }
  return {
    kind: "group",
    key: parts[0]?.seq ?? 0,
    parts,
    counts: [...counts.entries()].map(([category, calls]) => [category, calls.size] as const),
    live,
    closed,
  };
}

/**
 * Lays a turn's parts out as roots. Non-blank reasoning and tool work join one group; a non-blank reply or a notice
 * ends it and stands alone. Blank text and reasoning neither join nor split. A group is closed when something follows
 * it or the turn has ended.
 */
export function processRoots(turn: Turn): readonly Root[] {
  const roots: Root[] = [];
  let open: ProcessPart[] = [];
  const flush = (closed: boolean) => {
    if (open.length > 0) {
      roots.push(group(open, closed));
      open = [];
    }
  };
  for (const part of turn.parts) {
    if (isProcess(part)) {
      if (part.kind === "thinking" && blank(part.text)) {
        continue;
      }
      open.push(part);
    } else if (part.kind === "text") {
      if (blank(part.text)) {
        continue;
      }
      flush(true);
      roots.push({ kind: "reply", key: part.seq, part });
    } else {
      flush(true);
      roots.push({ kind: "notice", key: part.seq, part });
    }
  }
  flush(turn.end !== null);
  return roots;
}

/**
 * Whether a turn may fold its process as a whole: it has ended done (not stopped or failed) and holds process work.
 */
export function wholeTurnFoldable(turn: Turn, roots: readonly Root[]): boolean {
  return turn.end?.outcome === "done" && roots.some((root) => root.kind === "group");
}

/** The words a title is made of, in the reader's language. */
export interface TitleWords {
  /** A category's phrase, lower case: done ("read files") or under way ("reading files"). */
  readonly phrase: (category: Category, tense: "done" | "live") => string;
  readonly and: string;
  readonly etc: string;
  readonly analysisDone: string;
  readonly analyzing: string;
  readonly thinkingNext: string;
}

const capital = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

/**
 * A group's title. Closed: the top three categories by count, without numbers, ties in the order they first
 * appeared ("Read files and searched code"; three are joined with commas, more add "etc."); none gives "Analysis
 * completed". Running: the live category ("Reading files"); with no live call, "Analyzing the request", or once work
 * is counted, the closed title and ", thinking about the next step".
 */
export function groupTitle(root: Extract<Root, { kind: "group" }>, words: TitleWords): string {
  if (!root.closed && root.live !== null) {
    return capital(words.phrase(root.live, "live"));
  }
  const ranked = root.counts
    .map(([category, count], order) => ({ category, count, order }))
    .sort((a, b) => b.count - a.count || a.order - b.order)
    .map(({ category }) => words.phrase(category, "done"));
  let summary: string;
  if (ranked.length === 0) {
    summary = "";
  } else if (ranked.length === 1) {
    summary = ranked[0] ?? "";
  } else if (ranked.length === 2) {
    summary = `${ranked[0] ?? ""} ${words.and} ${ranked[1] ?? ""}`;
  } else if (ranked.length === 3) {
    summary = `${ranked[0] ?? ""}, ${ranked[1] ?? ""} ${words.and} ${ranked[2] ?? ""}`;
  } else {
    summary = `${ranked.slice(0, 3).join(", ")}, ${words.etc}`;
  }
  if (root.closed) {
    return summary === "" ? words.analysisDone : capital(summary);
  }
  return summary === "" ? words.analyzing : `${capital(summary)}${words.thinkingNext}`;
}
