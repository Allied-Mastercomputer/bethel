import { describe, expect, it } from "vitest";
import { readFrameSizes } from "./frame-sizes";
import { createLayoutStore, sidebarMode } from "./layout-store";

const sizes = readFrameSizes();

function media(width: number) {
  return (query: string) => {
    const min = Number(/min-width: (\d+)px/.exec(query)?.[1] ?? 0);
    return {
      matches: width >= min,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    } as unknown as MediaQueryList;
  };
}

function memory(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

describe("layout store", () => {
  it("takes its sizes from the component tokens", () => {
    expect(sizes).toEqual({
      sidebarWidth: 280,
      sidebarMin: 264,
      sidebarMax: 420,
      sidebarRail: 56,
      panelMin: 300,
      panelFirstShare: 0.45,
      panelMaxShare: 0.7,
      centreMin: 400,
    });
  });

  it("picks the sidebar mode from the width class", () => {
    expect(sidebarMode(createLayoutStore(memory(), media(390), sizes).get())).toBe("drawer");
    expect(sidebarMode(createLayoutStore(memory(), media(900), sizes).get())).toBe("rail");
    expect(sidebarMode(createLayoutStore(memory(), media(1440), sizes).get())).toBe("expanded");
  });

  it("toggles the drawer on narrow screens and the rail above", () => {
    const narrow = createLayoutStore(memory(), media(390), sizes);
    narrow.toggleSidebar();
    expect(narrow.get().drawerOpen).toBe(true);
    const wide = createLayoutStore(memory(), media(1440), sizes);
    wide.toggleSidebar();
    expect(sidebarMode(wide.get())).toBe("rail");
    wide.toggleSidebar();
    expect(sidebarMode(wide.get())).toBe("expanded");
  });

  it("keeps widths, clamped, and nothing else", () => {
    const storage = memory();
    const store = createLayoutStore(storage, media(1440), sizes);
    store.setSidebarWidth(900, true);
    store.setPanelWidth(640, true);
    store.toggleSidebar();
    const again = createLayoutStore(storage, media(1440), sizes).get();
    expect(again.sidebarWidth).toBe(420);
    expect(again.panelWidth).toBe(640);
    expect(sidebarMode(again)).toBe("expanded");
  });

  it("reads broken stored widths as the defaults", () => {
    const store = createLayoutStore(memory({ "harness.layout": "{" }), media(1440), sizes);
    expect(store.get().sidebarWidth).toBe(280);
    expect(store.get().panelWidth).toBeNull();
  });

  it("collapses a sidebar expanded by hand when the panel opens on a medium screen", () => {
    const store = createLayoutStore(memory(), media(900), sizes);
    store.toggleSidebar();
    expect(sidebarMode(store.get())).toBe("expanded");
    store.panelOpened(900);
    expect(sidebarMode(store.get())).toBe("rail");
  });

  it("keeps the sidebar on a wide screen while the centre keeps its room", () => {
    const store = createLayoutStore(memory(), media(1440), sizes);
    store.panelOpened(1440);
    expect(sidebarMode(store.get())).toBe("expanded");
    store.setSidebarWidth(420, false);
    store.panelOpened(1024);
    expect(sidebarMode(store.get())).toBe("rail");
  });
});
