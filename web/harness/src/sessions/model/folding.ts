import type { PrefValue } from "../../prefs/prefs-schema";
import type { Root } from "./process";

export type WorkDetails = PrefValue<"workDetails">;
export type CollapseTiming = PrefValue<"collapseTiming">;
export type FoldedReplies = PrefValue<"foldedReplies">;

/** How a process group shows. */
export interface GroupView {
  /** The category summary, the summary with the live call's detail, or no header. */
  readonly header: "summary" | "detail" | "hidden";
  /** Folded, open within the height cap, or open without a cap. */
  readonly body: "collapsed" | "open" | "uncapped";
  /** Whether settled reasoning shows its first line while folded. */
  readonly preview: boolean;
}

/**
 * A group's view for the work-details mode, by the reference table: Compact shows the summary only; Standard the
 * summary with the live detail; Detailed opens a running group without a cap and folds it once it closes; Verbose
 * always shows the body, without a header.
 */
export function groupView(mode: WorkDetails, running: boolean): GroupView {
  switch (mode) {
    case "compact":
      return { header: "summary", body: "collapsed", preview: false };
    case "standard":
      return { header: running ? "detail" : "summary", body: "collapsed", preview: true };
    case "detailed":
      return running
        ? { header: "hidden", body: "uncapped", preview: true }
        : { header: "summary", body: "collapsed", preview: true };
    case "verbose":
      return { header: "hidden", body: "uncapped", preview: true };
  }
}

/** Where a turn stands for folding. */
export interface TurnFolding {
  /** It may fold as a whole (`wholeTurnFoldable`). */
  readonly foldable: boolean;
  /** A human message was sent after it. */
  readonly followed: boolean;
}

/**
 * Whether a turn starts folded: a foldable turn folds on completion, or, with "on next message", once the next human
 * message is sent; Verbose never folds a turn.
 */
export function startsFolded(
  mode: WorkDetails,
  timing: CollapseTiming,
  turn: TurnFolding,
): boolean {
  if (!turn.foldable || mode === "verbose") {
    return false;
  }
  return timing === "completion" || turn.followed;
}

/**
 * The roots a folded turn still shows: every reply and notice ("all replies"), or the final reply and the notices
 * ("final answer only"). An open turn shows every root.
 */
export function visibleRoots(
  roots: readonly Root[],
  folded: boolean,
  replies: FoldedReplies,
): readonly Root[] {
  if (!folded) {
    return roots;
  }
  const last = roots.findLast((root) => root.kind === "reply");
  return roots.filter(
    (root) =>
      root.kind === "notice" || (root.kind === "reply" && (replies === "all" || root === last)),
  );
}
