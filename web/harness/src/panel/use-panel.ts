import { useCallback, useMemo } from "react";
import { useLocation, useSearchParams } from "react-router";
import { usePanelKinds } from "./panel-registry";
import {
  closedPanel,
  closeTab,
  focusTab,
  formatTabs,
  openTab,
  PANEL_PARAM,
  readPanel,
  writePanel,
  type PanelState,
  type PanelTab,
} from "./panel-state";

/** The tabs a page had when its panel was hidden, by path, so showing it again brings them back. */
const hidden = new Map<string, PanelState>();

/** The right panel of the current page, and the ways to change it. */
export interface PanelControls {
  readonly state: PanelState;
  /** Whether the page has tabs to show or hide. */
  readonly available: boolean;
  /** Opens or focuses `tab`; `replace` keeps the history entry (an automatic open, not the reader's). */
  readonly open: (tab: PanelTab, options?: { readonly replace?: boolean }) => void;
  readonly close: (id: string) => void;
  readonly focus: (id: string) => void;
  /** Hides the panel, or shows the tabs it had when hidden; nothing on a page that has had none. */
  readonly toggle: () => void;
  readonly hide: () => void;
}

/** The right panel as the address holds it; unknown or unreadable tabs are dropped. */
export function usePanel(): PanelControls {
  const kinds = usePanelKinds();
  const { pathname } = useLocation();
  const [search, setSearch] = useSearchParams();
  const state = useMemo(
    () => readPanel(search, (tab) => kinds.get(tab.kind)?.reads(tab.param) ?? false),
    [search, kinds],
  );
  const apply = useCallback(
    (next: PanelState, push: boolean) => {
      setSearch((current) => writePanel(current, next), { replace: !push });
    },
    [setSearch],
  );
  return useMemo(
    () => ({
      state,
      available: state.open || hidden.has(pathname),
      open: (tab, options) => {
        apply(openTab(state, tab), options?.replace !== true);
      },
      close: (id) => {
        apply(closeTab(state, id), false);
      },
      focus: (id) => {
        apply(focusTab(state, id), false);
      },
      toggle: () => {
        if (state.open) {
          hidden.set(pathname, state);
          apply(closedPanel, false);
          return;
        }
        const tabs = hidden.get(pathname);
        if (tabs !== undefined) {
          apply(tabs, true);
          hidden.delete(pathname);
        }
      },
      hide: () => {
        if (state.open) {
          hidden.set(pathname, state);
          apply(closedPanel, false);
        }
      },
    }),
    [state, apply, pathname],
  );
}

/** The address of `path` with only `tabs` open in its panel, for links. */
export function panelHref(path: string, tabs: readonly PanelTab[]): string {
  const search = new URLSearchParams({ [PANEL_PARAM]: formatTabs(tabs) });
  return `${path}?${search.toString()}`;
}
