/** A completion the composer offers at the caret: a slash command at the start, or a mention of a book unit. */
export interface Trigger {
  readonly kind: "command" | "mention";
  /** What the reader typed after the `/` or `@`. */
  readonly query: string;
  /** Where the trigger starts (its `/` or `@`) and where the caret is. */
  readonly start: number;
  readonly end: number;
}

const COMMAND = /^\/([\p{L}\p{N}_-]*)$/u;
const MENTION = /(?:^|\s)@([^\s@]*)$/u;

/** The trigger the caret is in, if any: `/name` as the whole text so far, or `@word` after a space. */
export function triggerAt(text: string, caret: number): Trigger | null {
  const before = text.slice(0, caret);
  const command = COMMAND.exec(before);
  if (command) {
    return { kind: "command", query: command[1] ?? "", start: 0, end: caret };
  }
  const mention = MENTION.exec(before);
  if (mention) {
    const query = mention[1] ?? "";
    return { kind: "mention", query, start: caret - query.length - 1, end: caret };
  }
  return null;
}

/** The text with a trigger replaced by `insert` and a space, and where the caret goes. */
export function complete(
  text: string,
  trigger: Trigger,
  insert: string,
): { text: string; caret: number } {
  const head = text.slice(0, trigger.start) + insert + " ";
  return { text: head + text.slice(trigger.end), caret: head.length };
}
