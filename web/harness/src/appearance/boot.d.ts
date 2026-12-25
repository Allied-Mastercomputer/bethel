export declare const modes: readonly ["light", "dark", "system"];
export declare const densities: readonly ["comfortable", "compact"];
export declare const sharedThemes: readonly [
  "github",
  "steel",
  "neutral",
  "catppuccin",
  "gruvbox",
  "nord",
  "rose-pine",
  "tokyo-night",
];
export declare const darkSchemeQuery: string;

export type Mode = (typeof modes)[number];
export type Density = (typeof densities)[number];
export type SharedTheme = (typeof sharedThemes)[number];

/** The look a person picked: colour mode, density and theme. */
export interface Appearance {
  readonly mode: Mode;
  readonly density: Density;
  readonly theme: string;
}

/** Where an app keeps the appearance, its defaults and the values each part may take. */
export interface AppearanceSchema {
  readonly storageKey: string;
  readonly defaults: Appearance;
  readonly choices: {
    readonly mode: readonly Mode[];
    readonly density: readonly Density[];
    readonly theme: readonly string[];
  };
}

export declare function appearanceSchema(options: {
  readonly storageKey: string;
  readonly themes?: readonly string[];
  readonly defaults?: Appearance;
}): AppearanceSchema;
export declare function readAppearance(storage: Pick<Storage, "getItem">, schema: AppearanceSchema): Appearance;
export declare function applyAppearance(root: HTMLElement, appearance: Appearance, systemDark: boolean): void;
export declare function appearanceBootScript(schema: AppearanceSchema): string;
