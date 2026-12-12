/** Colour modes: fixed light or dark, or the system's preference. */
export const modes = ["light", "dark", "system"] as const;

/** Spacing densities of the token set. */
export const densities = ["comfortable", "compact"] as const;

export type Mode = (typeof modes)[number];
export type Density = (typeof densities)[number];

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

/**
 * An app's appearance schema: its storage key, its themes (its own first, then the shared ones; `neutral` is the
 * base set without a theme layer) and its defaults.
 */
export function appearanceSchema({
  storageKey,
  themes,
  defaults,
}: {
  readonly storageKey: string;
  readonly themes: readonly string[];
  readonly defaults: Appearance;
}): AppearanceSchema {
  return { storageKey, defaults, choices: { mode: modes, density: densities, theme: themes } };
}

/** The media query of the system's dark preference. */
export const darkSchemeQuery = "(prefers-color-scheme: dark)";

/**
 * Reads the stored appearance, taking the default for each missing or unknown value.
 * Self-contained, because the boot script inlines its source.
 */
export function readAppearance(storage: Pick<Storage, "getItem">, schema: AppearanceSchema): Appearance {
  let stored: unknown;
  try {
    stored = JSON.parse(storage.getItem(schema.storageKey) ?? "null");
  } catch {
    stored = null;
  }
  const record: Partial<Record<keyof Appearance, unknown>> =
    typeof stored === "object" && stored !== null ? stored : {};
  const mode = schema.choices.mode.find((choice) => choice === record.mode) ?? schema.defaults.mode;
  const density =
    schema.choices.density.find((choice) => choice === record.density) ?? schema.defaults.density;
  const theme = schema.choices.theme.find((choice) => choice === record.theme) ?? schema.defaults.theme;
  return { mode, density, theme };
}

/**
 * Puts the appearance on the root element: the `dark` class, the colour scheme, `data-density` and `data-theme`.
 * Self-contained, because the boot script inlines its source.
 */
export function applyAppearance(root: HTMLElement, appearance: Appearance, systemDark: boolean): void {
  const dark = appearance.mode === "dark" || (appearance.mode === "system" && systemDark);
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
  root.dataset.density = appearance.density;
  if (appearance.theme === "neutral") {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = appearance.theme;
  }
}

/**
 * The inline script that applies the stored appearance before the first paint; an app puts it first in its page
 * head (the Vite config's `transformIndexHtml`).
 */
export function appearanceBootScript(schema: AppearanceSchema): string {
  return [
    "try{",
    `(${applyAppearance.toString()})(document.documentElement,`,
    `(${readAppearance.toString()})(localStorage,${JSON.stringify(schema)}),`,
    `matchMedia(${JSON.stringify(darkSchemeQuery)}).matches)`,
    "}catch{}",
  ].join("");
}
