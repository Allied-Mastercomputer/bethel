import type { Turn } from "./fold";

/** What a session's turns did, for the statistics dock. */
export interface Activity {
  readonly turns: number;
  readonly steps: number;
  /** Output tokens per second over the timed turns; null when no turn has both times and usage. */
  readonly speed: number | null;
}

/** The activity of a transcript's ended turns. */
export function activityOf(turns: readonly Turn[]): Activity {
  let output = 0;
  let seconds = 0;
  let steps = 0;
  let ended = 0;
  for (const turn of turns) {
    steps += turn.parts.filter((part) => part.kind === "tool").length;
    if (turn.end === null) {
      continue;
    }
    ended += 1;
    const start = turn.startedAt === null ? Number.NaN : Date.parse(turn.startedAt);
    const end = turn.endedAt === null ? Number.NaN : Date.parse(turn.endedAt);
    if (turn.usage !== null && !Number.isNaN(start) && !Number.isNaN(end) && end > start) {
      output += turn.usage.tokens.output;
      seconds += (end - start) / 1000;
    }
  }
  return { turns: ended, steps, speed: seconds > 0 ? output / seconds : null };
}
