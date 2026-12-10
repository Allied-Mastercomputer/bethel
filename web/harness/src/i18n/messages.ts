import type { AppMessages } from "../register";
import type { en } from "./en";

/** The languages the harness speaks; English is the default. */
export const languages = ["en", "vi"] as const;

export type Language = (typeof languages)[number];

/** The app's message keys (the harness's own when the app declares no table). */
export type MessageKey = keyof AppMessages & string;

/** A full message table of the app, one text per key. */
export type Messages = Readonly<Record<MessageKey, string>>;

/** A full message table of the harness's own keys, one text per key. */
export type HarnessMessages = Readonly<Record<keyof typeof en, string>>;

type Placeholders<Text> = Text extends `${string}{${infer Name}}${infer Rest}`
  ? Name | Placeholders<Rest>
  : never;

/** The values a message needs: none, or one per `{name}` placeholder in its English text. */
export type MessageVars<K extends MessageKey> = [Placeholders<AppMessages[K]>] extends [never]
  ? []
  : [vars: Readonly<Record<Placeholders<AppMessages[K]>, string | number>>];

/** The keys of messages without placeholders. */
export type PlainMessageKey = {
  [K in MessageKey]: MessageVars<K> extends [] ? K : never;
}[MessageKey];

const placeholder = /\{(\w+)\}/g;

/** The names of the placeholders in a message text. */
export function placeholdersOf(text: string): string[] {
  return Array.from(text.matchAll(placeholder), (match) => match[1] ?? "");
}

/** Fills a message's placeholders; a placeholder without a value stays as written. */
export function format(text: string, vars: Readonly<Record<string, string | number>> = {}): string {
  return text.replace(placeholder, (match, name: string) => String(vars[name] ?? match));
}
