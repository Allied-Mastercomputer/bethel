import type { SessionEvent } from "../../wire";

/** A prompt shown at once, before the session's event for it arrives. */
export interface Echo {
  readonly id: number;
  readonly text: string;
  /** How many session events there were when it was sent; its event comes after them. */
  readonly after: number;
  /** The command failed, so no event will come; the reader may send it again. */
  readonly failed: boolean;
}

/**
 * The echoes still to show: each is dropped once a `prompt` event with its text arrives after it was sent, one event
 * per echo, in order. Failed echoes stay until the reader acts on them.
 */
export function liveEchoes(
  echoes: readonly Echo[],
  events: readonly SessionEvent[],
): readonly Echo[] {
  const used = new Set<number>();
  return echoes.filter((echo) => {
    if (echo.failed) {
      return true;
    }
    const index = events.findIndex(
      (event, at) =>
        at >= echo.after && !used.has(at) && event.type === "prompt" && event.text === echo.text,
    );
    if (index < 0) {
      return true;
    }
    used.add(index);
    return false;
  });
}
