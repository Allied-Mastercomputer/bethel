// The appearance an app keeps: plain JavaScript, so an app's Vite config (run by Node, which does not strip types in
// node_modules) can build the boot script from it. Types in boot.d.ts.

/** Colour modes: fixed light or dark, or the system's preference. */
export const modes = ["light", "dark", "system"];

/** Spacing densities of the token set. */
export const densities = ["comfortable", "compact"];

/** The media query of the system's dark preference. */
export const darkSchemeQuery = "(prefers-color-scheme: dark)";

/** The themes of the token set, the default first; `neutral` is the base set without a theme layer. */
export const sharedThemes = ["github", "steel", "neutral", "catppuccin", "gruvbox", "nord", "rose-pine", "tokyo-night"];

/** The appearance an app opens in unless it names its own. */
const sharedDefaults = { mode: "dark", density: "comfortable", theme: "github" };

/**
 * An app's appearance schema: the key it is stored under, and the themes and defaults, which are the shared ones
 * unless the app brings a theme of its own.
 */
export function appearanceSchema({ storageKey, themes = sharedThemes, defaults = sharedDefaults }) {
  return { storageKey, defaults, choices: { mode: modes, density: densities, theme: themes } };
}

/**
 * Reads the stored appearance, taking the default for each missing or unknown value.
 * Self-contained, because the boot script inlines its source.
 */
export function readAppearance(storage, schema) {
  let stored;
  try {
    stored = JSON.parse(storage.getItem(schema.storageKey) ?? "null");
  } catch {
    stored = null;
  }
  const record = typeof stored === "object" && stored !== null ? stored : {};
  const mode = schema.choices.mode.find((choice) => choice === record.mode) ?? schema.defaults.mode;
  const density = schema.choices.density.find((choice) => choice === record.density) ?? schema.defaults.density;
  const theme = schema.choices.theme.find((choice) => choice === record.theme) ?? schema.defaults.theme;
  return { mode, density, theme };
}

/**
 * Puts the appearance on the root element: the `dark` class, the colour scheme, `data-density` and `data-theme`.
 * Self-contained, because the boot script inlines its source.
 */
export function applyAppearance(root, appearance, systemDark) {
  const dark = appearance.mode === "dark" || (appearance.mode === "system" && systemDark);
  root.classList.toggle("dark", dark);
  // "only" keeps a browser that darkens light pages by itself from recolouring a light theme
  root.style.colorScheme = dark ? "dark" : "only light";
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
export function appearanceBootScript(schema) {
  return [
    "try{",
    `(${applyAppearance.toString()})(document.documentElement,`,
    `(${readAppearance.toString()})(localStorage,${JSON.stringify(schema)}),`,
    `matchMedia(${JSON.stringify(darkSchemeQuery)}).matches)`,
    "}catch{}",
  ].join("");
}
