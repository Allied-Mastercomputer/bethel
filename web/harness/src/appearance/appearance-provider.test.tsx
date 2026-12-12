import { act, render, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { useAppearance } from "./appearance-context";
import { AppearanceProvider } from "./appearance-provider";
import { appearanceSchema } from "./settings";

const schema = appearanceSchema({
  storageKey: "test.appearance",
  themes: ["house", "neutral"],
  defaults: { mode: "system", density: "comfortable", theme: "house" },
});

function wrapper({ children }: { readonly children: ReactNode }) {
  return <AppearanceProvider schema={schema}>{children}</AppearanceProvider>;
}

describe("AppearanceProvider", () => {
  afterEach(() => {
    localStorage.clear();
  });

  it("starts from the stored appearance", () => {
    localStorage.setItem(schema.storageKey, JSON.stringify({ density: "compact" }));
    const { result } = renderHook(() => useAppearance(), { wrapper });
    expect(result.current.appearance.density).toBe("compact");
  });

  it("applies and stores a change", () => {
    const { result } = renderHook(() => useAppearance(), { wrapper });
    act(() => {
      result.current.update({ mode: "dark", theme: "neutral" });
    });
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(JSON.parse(localStorage.getItem(schema.storageKey) ?? "null")).toMatchObject({
      mode: "dark",
      theme: "neutral",
    });
  });

  it("refuses to run without a provider", () => {
    expect(() => render(<Probe />)).toThrow(/AppearanceProvider/);
  });
});

function Probe() {
  useAppearance();
  return null;
}
