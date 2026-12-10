/** One client preference: its default and the values it may take. */
export interface PrefSpec {
  readonly default: string;
  readonly choices: readonly string[];
}

/**
 * The client preferences of the conversation, kept on the device.
 * - `workDetails`: how much of a turn's work the transcript shows;
 * - `collapseTiming`: when a finished turn folds its work: when it completes, or when the next message is sent;
 * - `foldedReplies`: what a folded turn still shows: every reply, or the final answer only;
 * - `proseSize`: how large long prose (chapters, the quick translation) reads; the rest of the UI keeps its size.
 */
export const prefSchema = {
  workDetails: { default: "standard", choices: ["compact", "standard", "detailed", "verbose"] },
  collapseTiming: { default: "completion", choices: ["completion", "next-message"] },
  foldedReplies: { default: "all", choices: ["all", "final"] },
  proseSize: { default: "normal", choices: ["normal", "large", "larger"] },
} as const satisfies Record<string, PrefSpec>;

export type PrefSchema = typeof prefSchema;
export type PrefName = keyof PrefSchema;
export type PrefValue<N extends PrefName> = PrefSchema[N]["choices"][number];
export type Prefs = { readonly [N in PrefName]: PrefValue<N> };