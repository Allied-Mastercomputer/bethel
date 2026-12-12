/**
 * @vitest-environment-options { "runScripts": "dangerously" }
 */
import { afterEach, describe, expect, it } from "vitest";
import { appearanceBootScript, appearanceSchema, applyAppearance, readAppearance } from "./settings";

const themeSchema = appearanceSchema({
  storageKey: "test.appearance",
  themes: ["house", "nord", "neutral"],
  defaults: { mode: "system", density: "comfortable", theme: "house" },
});
const themeBootScript = appearanceBootScript(themeSchema);

function storageWith(value: string | null): Pick<Storage, "getItem"> {
  return { getItem: () => value };
}

describe("readAppearance", () => {
  it("returns the defaults when nothing is stored", () => {
    expect(readAppearance(storageWith(null), themeSchema)).toEqual(themeSchema.defaults);
  });

  it("returns the defaults when the stored value is not JSON", () => {
    expect(readAppearance(storageWith("{"), themeSchema)).toEqual(themeSchema.defaults);
  });

  it("keeps known values and replaces unknown ones", () => {
    const stored = JSON.stringify({ mode: "dark", density: "huge", theme: "neutral" });
    expect(readAppearance(storageWith(stored), themeSchema)).toEqual({
      mode: "dark",
      density: "comfortable",
      theme: "neutral",
    });
  });
});

describe("applyAppearance", () => {
  it("marks dark mode, density and theme on the root", () => {
    const root = document.createElement("html");
    applyAppearance(root, { mode: "dark", density: "compact", theme: "house" }, false);
    expect(root).toHaveClass("dark");
    expect(root.dataset).toMatchObject({ density: "compact", theme: "house" });
    expect(root.style.colorScheme).toBe("dark");
  });

  it("follows the system in system mode", () => {
    const root = document.createElement("html");
    applyAppearance(root, { mode: "system", density: "comfortable", theme: "house" }, true);
    expect(root).toHaveClass("dark");
    applyAppearance(root, { mode: "system", density: "comfortable", theme: "house" }, false);
    expect(root).not.toHaveClass("dark");
  });

  it("drops the theme attribute for the neutral theme", () => {
    const root = document.createElement("html");
    applyAppearance(root, { mode: "light", density: "comfortable", theme: "house" }, false);
    applyAppearance(root, { mode: "light", density: "comfortable", theme: "neutral" }, false);
    expect(root.dataset.theme).toBeUndefined();
  });
});

/** Runs source the way the page runs an inline script, in the page's own global scope. */
function runInPage(source: string): void {
  const script = document.createElement("script");
  script.textContent = source;
  document.head.append(script);
  script.remove();
}

function bootWithSystemScheme(dark: boolean): void {
  runInPage(`window.matchMedia = () => ({ matches: ${String(dark)} });`);
  runInPage(themeBootScript);
}

describe("appearanceBootScript", () => {
  afterEach(() => {
    const root = document.documentElement;
    root.className = "";
    root.removeAttribute("style");
    root.removeAttribute("data-density");
    root.removeAttribute("data-theme");
  });

  it("applies the stored settings to the page root", () => {
    localStorage.setItem(
      themeSchema.storageKey,
      JSON.stringify({ mode: "dark", density: "compact", theme: "house" }),
    );
    bootWithSystemScheme(false);
    expect(document.documentElement).toHaveClass("dark");
    expect(document.documentElement.dataset).toMatchObject({
      density: "compact",
      theme: "house",
    });
  });

  it("applies the defaults, following the system scheme, when nothing is stored", () => {
    bootWithSystemScheme(true);
    expect(document.documentElement).toHaveClass("dark");
    expect(document.documentElement.dataset).toMatchObject({
      density: themeSchema.defaults.density,
      theme: themeSchema.defaults.theme,
    });
  });
});