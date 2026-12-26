import type {
  DiffRow,
  Level,
  SessionEvent,
  SessionFollowItem,
  SessionInfo,
  SessionRow,
  SessionState,
  Tokens,
  ToolOutcome,
  TurnOutcome,
  QueuedPrompt,
} from "../../wire";

/** One piece of a turn as the transcript shows it. `seq` is the session place of the event that opened it. */
export type Part =
  | { readonly kind: "text"; readonly seq: number; readonly text: string }
  | { readonly kind: "thinking"; readonly seq: number; readonly text: string }
  | {
      readonly kind: "tool";
      readonly seq: number;
      readonly call: number;
      readonly name: string;
      readonly detail: string;
      readonly output: string;
      readonly outcome: ToolOutcome | null;
      readonly result: string;
    }
  | {
      readonly kind: "diff";
      readonly seq: number;
      readonly call: number | null;
      readonly path: string;
      readonly lines: readonly DiffRow[];
    }
  | {
      readonly kind: "approval";
      readonly seq: number;
      readonly call: number;
      readonly name: string;
      readonly detail: string;
      readonly reason: string | null;
      readonly allowed: boolean | null;
    }
  | {
      readonly kind: "question";
      readonly seq: number;
      readonly id: number;
      readonly text: string;
      readonly options: readonly string[];
      readonly answer: string | null;
    }
  | { readonly kind: "notice"; readonly seq: number; readonly level: Level; readonly text: string };

/** What one turn cost. */
export interface TurnUsage {
  readonly model: string | null;
  readonly tokens: Tokens;
  readonly costMicros: number | null;
}

/** A prompt and what the agent did with it, up to its end when it has ended. */
export interface Turn {
  /** The session place of the prompt; 0 for what came before the first prompt. */
  readonly seq: number;
  readonly prompt: string | null;
  readonly parts: readonly Part[];
  readonly usage: TurnUsage | null;
  readonly end: TurnOutcome | null;
  /** When the turn's prompt (or first event) and its end were recorded (RFC 3339); null when not known. */
  readonly startedAt: string | null;
  readonly endedAt: string | null;
}

/** A session as the page shows it. */
export interface Transcript {
  readonly info: SessionInfo | null;
  readonly state: SessionState;
  readonly turns: readonly Turn[];
}

interface MutableTurn {
  seq: number;
  prompt: string | null;
  parts: Part[];
  usage: TurnUsage | null;
  end: TurnOutcome | null;
  startedAt: string | null;
  endedAt: string | null;
}

function replaceLast<T extends Part>(
  parts: Part[],
  match: (part: Part) => part is T,
  change: (part: T) => Part,
) {
  for (let index = parts.length - 1; index >= 0; index -= 1) {
    const part = parts[index];
    if (part !== undefined && match(part)) {
      parts[index] = change(part);
      return;
    }
  }
}

const isTool =
  (call: number) =>
  (part: Part): part is Extract<Part, { kind: "tool" }> =>
    part.kind === "tool" && part.call === call;
const isApproval =
  (call: number) =>
  (part: Part): part is Extract<Part, { kind: "approval" }> =>
    part.kind === "approval" && part.call === call;
const isQuestion =
  (id: number) =>
  (part: Part): part is Extract<Part, { kind: "question" }> =>
    part.kind === "question" && part.id === id;

/**
 * Folds a session's events, in order from its first, into turns. An event's session place is its position in that
 * order, from 1. Text and thinking chunks that follow each other join one part; a tool's output, an approval's answer
 * and a question's answer update the part they belong to. An event kind this client does not know shows as a notice
 * with its name. `times` holds when each event was recorded, at the same index, when the host sent them.
 */
export function fold(
  events: readonly SessionEvent[],
  initial: SessionInfo | null = null,
  times: readonly string[] = [],
): Transcript {
  let info = initial;
  let state: SessionState = initial?.state ?? "idle";
  const turns: MutableTurn[] = [];
  const begin = (seq: number, prompt: string | null): MutableTurn => {
    const turn: MutableTurn = {
      seq: turns.length === 0 && prompt === null ? 0 : seq,
      prompt,
      parts: [],
      usage: null,
      end: null,
      startedAt: times[seq - 1] ?? null,
      endedAt: null,
    };
    turns.push(turn);
    return turn;
  };
  const current = (seq: number): MutableTurn => {
    const turn = turns.at(-1);
    return turn === undefined || turn.end !== null ? begin(seq, null) : turn;
  };

  events.forEach((event, index) => {
    const seq = index + 1;
    switch (event.type) {
      case "attached":
        info = event.info;
        state = event.info.state;
        return;
      case "state": {
        state = event.state;
        const end = turns.at(-1)?.end?.outcome;
        // a retry goes on from a turn that failed or was stopped, with no prompt of its own
        if (state === "running" && (end === "failed" || end === "cancelled")) {
          begin(seq, null);
        }
        return;
      }
      case "prompt": {
        const turn = turns.at(-1);
        // the agent runs for this prompt, not for a retry
        if (turn?.end === null && turn.prompt === null && turn.parts.length === 0) {
          turns.pop();
        }
        begin(seq, event.text);
        return;
      }
      case "text":
      case "thinking": {
        const { parts } = current(seq);
        const last = parts.at(-1);
        if (last?.kind === event.type) {
          parts[parts.length - 1] = { ...last, text: last.text + event.text };
        } else {
          parts.push({ kind: event.type, seq, text: event.text });
        }
        return;
      }
      case "tool_call":
        current(seq).parts.push({
          kind: "tool",
          seq,
          call: event.call,
          name: event.name,
          detail: event.detail,
          output: "",
          outcome: null,
          result: "",
        });
        return;
      case "tool_output":
        replaceLast(current(seq).parts, isTool(event.call), (part) => ({
          ...part,
          output: part.output === "" ? event.text : `${part.output}\n${event.text}`,
        }));
        return;
      case "tool_done":
        replaceLast(current(seq).parts, isTool(event.call), (part) => ({
          ...part,
          outcome: event.outcome,
          result: event.text,
        }));
        return;
      case "diff":
        current(seq).parts.push({
          kind: "diff",
          seq,
          call: event.call,
          path: event.path,
          lines: event.lines,
        });
        return;
      case "approval":
        current(seq).parts.push({
          kind: "approval",
          seq,
          call: event.call,
          name: event.name,
          detail: event.detail,
          reason: event.reason,
          allowed: null,
        });
        return;
      case "approved":
        replaceLast(current(seq).parts, isApproval(event.call), (part) => ({
          ...part,
          allowed: event.allow,
        }));
        return;
      case "question":
        current(seq).parts.push({
          kind: "question",
          seq,
          id: event.id,
          text: event.text,
          options: event.options,
          answer: null,
        });
        return;
      case "answered":
        replaceLast(current(seq).parts, isQuestion(event.id), (part) => ({
          ...part,
          answer: event.text,
        }));
        return;
      case "usage":
        current(seq).usage = {
          model: event.model,
          tokens: event.tokens,
          costMicros: event.cost_micros,
        };
        return;
      case "notice":
        current(seq).parts.push({ kind: "notice", seq, level: event.level, text: event.text });
        return;
      case "turn_end": {
        const turn = current(seq);
        turn.end = event.outcome;
        turn.endedAt = times[seq - 1] ?? null;
        return;
      }
      default: {
        const unknown: { readonly type: string } = event;
        current(seq).parts.push({ kind: "notice", seq, level: "info", text: unknown.type });
      }
    }
  });
  return { info, state, turns };
}

/** What `harness/session/follow` has delivered so far, as of its latest snapshot. */
export interface Followed {
  readonly row: SessionRow;
  readonly events: readonly SessionEvent[];
  /** When each event was recorded (RFC 3339), at the same index as `events`. */
  readonly times: readonly string[];
  readonly queue: readonly QueuedPrompt[];
}

/**
 * The session as of the latest snapshot and the items after it: the snapshot holds every event so far, so the
 * events after it continue its order.
 */
export function followed(items: readonly SessionFollowItem[]): Followed | null {
  const start = items.findLastIndex((item) => item.type === "snapshot");
  const snapshot = items[start];
  if (snapshot?.type !== "snapshot") {
    return null;
  }
  let queue: readonly QueuedPrompt[] = snapshot.queue;
  const events: SessionEvent[] = snapshot.events.map((stamped) => stamped.event);
  const times: string[] = snapshot.events.map((stamped) => stamped.at);
  for (const item of items.slice(start + 1)) {
    if (item.type === "event") {
      events.push(item.event);
      times.push(item.at);
    } else if (item.type === "queue") {
      queue = item.items;
    }
  }
  return { row: snapshot.row, events, times, queue };
}
