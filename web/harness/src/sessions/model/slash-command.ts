/** What is typed of a command up to the caret, when the text so far is only `/name`; null otherwise. */
export function commandAt(text: string, caret: number): string | null {
  return /^\/([\p{L}\p{N}_-]*)$/u.exec(text.slice(0, caret))?.[1] ?? null;
}

/** The text with the command `typed` so far written out as `name`, and a space after it. */
export function complete(text: string, typed: string, name: string): string {
  return `/${name} ${text.slice(typed.length + 1)}`;
}
