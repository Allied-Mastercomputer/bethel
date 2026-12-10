import { storageKey } from "../lib/storage";
import { createContext, useContext, useSyncExternalStore } from "react";
import type { FrameSizes } from "./frame-sizes";

/** The width classes the frame switches on: below 768 px, 768–1023 px, and 1024 px up. */
export type Viewport = "narrow" | "medium" | "wide";

/** How the sidebar shows: a modal drawer (narrow), a 56 px rail, or expanded. */
export type SidebarMode = "drawer" | "rail" | "expanded";

/** The frame's layout. Widths are kept on the device; the rest resets on reload. */
export interface LayoutState {
  readonly viewport: Viewport;
  readonly sidebarWidth: number;
  /** Collapsed to the rail by hand (true), expanded by hand (false), or as the width decides (null). */
  readonly sidebarCollapsed: boolean | null;
  readonly drawerOpen: boolean;
  /** The panel's width in pixels once the reader resized it; null until then (it opens at 45 %). */
  readonly panelWidth: number | null;
  readonly panelFullscreen: boolean;
}

const widthsKey = () => storageKey("layout");
const MEDIUM = "(min-width: 768px)";
const WIDE = "(min-width: 1024px)";

/** The frame's layout store: state, the ways to change it, and subscription for `useSyncExternalStore`. */
export interface LayoutStore {
  /** The layout sizes from the component tokens. */
  readonly sizes: FrameSizes;
  readonly get: () => LayoutState;
  readonly subscribe: (listener: () => void) => () => void;
  /** Mod+B and the sidebar's toggle: the drawer below 768 px, the rail above. */
  readonly toggleSidebar: () => void;
  readonly setDrawer: (open: boolean) => void;
  readonly setSidebarWidth: (width: number, keep: boolean) => void;
  readonly setPanelWidth: (width: number, keep: boolean) => void;
  readonly setPanelFullscreen: (fullscreen: boolean) => void;
  /** The panel opened: a sidebar expanded by hand on a medium screen, or one that leaves the centre too narrow, collapses. */
  readonly panelOpened: (viewportWidth: number) => void;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

function readWidths(
  storage: Pick<Storage, "getItem">,
  sizes: FrameSizes,
): Pick<LayoutState, "sidebarWidth" | "panelWidth"> {
  try {
    const stored: unknown = JSON.parse(storage.getItem(widthsKey()) ?? "null");
    const record =
      typeof stored === "object" && stored !== null ? (stored as Record<string, unknown>) : {};
    const sidebar =
      typeof record.sidebar === "number"
        ? clamp(record.sidebar, sizes.sidebarMin, sizes.sidebarMax)
        : sizes.sidebarWidth;
    const panel =
      typeof record.panel === "number" && record.panel >= sizes.panelMin ? record.panel : null;
    return { sidebarWidth: sidebar, panelWidth: panel };
  } catch {
    return { sidebarWidth: sizes.sidebarWidth, panelWidth: null };
  }
}

/** The sidebar's mode for a layout. */
export function sidebarMode(state: LayoutState): SidebarMode {
  if (state.viewport === "narrow") {
    return "drawer";
  }
  const collapsed = state.sidebarCollapsed ?? state.viewport === "medium";
  return collapsed ? "rail" : "expanded";
}

/** A layout store over `storage` (the widths), `media` (the width classes) and the token `sizes`. */
export function createLayoutStore(
  storage: Pick<Storage, "getItem" | "setItem">,
  media: (query: string) => MediaQueryList,
  sizes: FrameSizes,
): LayoutStore {
  const medium = media(MEDIUM);
  const wide = media(WIDE);
  const viewport = (): Viewport => (wide.matches ? "wide" : medium.matches ? "medium" : "narrow");
  let state: LayoutState = {
    viewport: viewport(),
    ...readWidths(storage, sizes),
    sidebarCollapsed: null,
    drawerOpen: false,
    panelFullscreen: false,
  };
  const listeners = new Set<() => void>();
  const set = (next: Partial<LayoutState>) => {
    state = { ...state, ...next };
    for (const listener of listeners) {
      listener();
    }
  };
  const keep = () => {
    storage.setItem(
      widthsKey(),
      JSON.stringify({ sidebar: state.sidebarWidth, panel: state.panelWidth }),
    );
  };
  const onMedia = () => {
    const next = viewport();
    if (next !== state.viewport) {
      // The automatic rule applies again after a width class change; the drawer only exists on narrow screens.
      set({ viewport: next, sidebarCollapsed: null, drawerOpen: false });
    }
  };
  return {
    sizes,
    get: () => state,
    subscribe: (listener) => {
      if (listeners.size === 0) {
        medium.addEventListener("change", onMedia);
        wide.addEventListener("change", onMedia);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          medium.removeEventListener("change", onMedia);
          wide.removeEventListener("change", onMedia);
        }
      };
    },
    toggleSidebar: () => {
      if (state.viewport === "narrow") {
        set({ drawerOpen: !state.drawerOpen });
      } else {
        set({ sidebarCollapsed: sidebarMode(state) === "expanded" });
      }
    },
    setDrawer: (open) => {
      set({ drawerOpen: open });
    },
    setSidebarWidth: (width, persist) => {
      set({ sidebarWidth: clamp(Math.round(width), sizes.sidebarMin, sizes.sidebarMax) });
      if (persist) {
        keep();
      }
    },
    setPanelWidth: (width, persist) => {
      set({ panelWidth: Math.max(Math.round(width), sizes.panelMin) });
      if (persist) {
        keep();
      }
    },
    setPanelFullscreen: (fullscreen) => {
      set({ panelFullscreen: fullscreen });
    },
    panelOpened: (viewportWidth) => {
      if (sidebarMode(state) !== "expanded") {
        return;
      }
      const byHand = state.sidebarCollapsed === false && state.viewport === "medium";
      const tooNarrow = viewportWidth - state.sidebarWidth - sizes.centreMin < sizes.panelMin;
      if (byHand || tooNarrow) {
        set({ sidebarCollapsed: true });
      }
    },
  };
}

export const LayoutContext = createContext<LayoutStore | null>(null);

/** The frame's layout store; only inside the app frame. */
export function useLayoutStore(): LayoutStore {
  const store = useContext(LayoutContext);
  if (store === null) {
    throw new Error("useLayoutStore needs the app frame above it.");
  }
  return store;
}

/** The frame's layout, re-rendering on change. */
export function useLayout(): LayoutState {
  const store = useLayoutStore();
  return useSyncExternalStore(store.subscribe, store.get);
}
