/** One client preference: its default and the values it may take. */
export interface PrefSpec {
  readonly default: string;
  readonly choices: readonly string[];
}

/** What the reader sets on the device: `proseSize` is how large long text reads; the rest of the UI keeps its size. */
export const prefSchema = {
  proseSize: { default: "normal", choices: ["normal", "large", "larger"] },
} as const satisfies Record<string, PrefSpec>;

export type PrefSchema = typeof prefSchema;
export type PrefName = keyof PrefSchema;
export type PrefValue<N extends PrefName> = PrefSchema[N]["choices"][number];
export type Prefs = { readonly [N in PrefName]: PrefValue<N> };