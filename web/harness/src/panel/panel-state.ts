/** One open tab of the right panel: its kind and its parameter as the address holds it. */
export interface PanelTab {
  readonly kind: string;
  readonly param: string;
}

/** The right panel as the address holds it: open or not, its tabs and the index of the active one. */
export interface PanelState {
  readonly open: boolean;
  readonly tabs: readonly PanelTab[];
  readonly active: number;
}

/** The search parameter that lists the tabs; present (even empty) when the panel is open. */
export const PANEL_PARAM = "panel";
/** The search parameter of the active tab's index. */
export const ACTIVE_PARAM = "active";

const KIND = /^[a-z][a-z-]*$/;

export const closedPanel: PanelState = { open: false, tabs: [], active: 0 };

/** A tab's id: its kind and parameter, so one chapter opens once. */
export const tabId = (tab: PanelTab): string => `${tab.kind}:${tab.param}`;

/** A parameter with `%` and `,` escaped, so it splits from its neighbours and decodes back as written. */
const escapeParam = (param: string) => param.replaceAll("%", "%25").replaceAll(",", "%2C");

/** The tab list as the address writes it: `kind:param` items joined by commas, `%` and `,` escaped. */
export function formatTabs(tabs: readonly PanelTab[]): string {
  return tabs.map((tab) => `${tab.kind}:${escapeParam(tab.param)}`).join(",");
}

/** The tabs of an address value; malformed items and kinds `known` refuses are dropped, never thrown. */
export function parseTabs(value: string, known: (tab: PanelTab) => boolean): PanelTab[] {
  const tabs: PanelTab[] = [];
  const seen = new Set<string>();
  for (const item of value.split(",")) {
    const colon = item.indexOf(":");
    if (colon <= 0) {
      continue;
    }
    const kind = item.slice(0, colon);
    let param: string;
    try {
      param = decodeURIComponent(item.slice(colon + 1));
    } catch {
      continue;
    }
    const tab = { kind, param };
    if (KIND.test(kind) && !seen.has(tabId(tab)) && known(tab)) {
      seen.add(tabId(tab));
      tabs.push(tab);
    }
  }
  return tabs;
}

/** The panel of a search string. */
export function readPanel(search: URLSearchParams, known: (tab: PanelTab) => boolean): PanelState {
  const value = search.get(PANEL_PARAM);
  if (value === null) {
    return closedPanel;
  }
  const tabs = parseTabs(value, known);
  const active = Number.parseInt(search.get(ACTIVE_PARAM) ?? "0", 10);
  return {
    open: true,
    tabs,
    active: Number.isInteger(active)
      ? Math.min(Math.max(active, 0), Math.max(tabs.length - 1, 0))
      : 0,
  };
}

/** The search string with the panel written into it; the other parameters stay. */
export function writePanel(search: URLSearchParams, panel: PanelState): URLSearchParams {
  const next = new URLSearchParams(search);
  next.delete(PANEL_PARAM);
  next.delete(ACTIVE_PARAM);
  if (panel.open) {
    next.set(PANEL_PARAM, formatTabs(panel.tabs));
    if (panel.active > 0) {
      next.set(ACTIVE_PARAM, String(panel.active));
    }
  }
  return next;
}

/** The panel with `tab` open and active: focused when it is open already, added at the end otherwise. */
export function openTab(panel: PanelState, tab: PanelTab): PanelState {
  const index = panel.tabs.findIndex((open) => tabId(open) === tabId(tab));
  if (index >= 0) {
    return { open: true, tabs: panel.tabs, active: index };
  }
  return { open: true, tabs: [...panel.tabs, tab], active: panel.tabs.length };
}

/** The panel with `id` focused; unchanged when no tab has that id. */
export function focusTab(panel: PanelState, id: string): PanelState {
  const index = panel.tabs.findIndex((tab) => tabId(tab) === id);
  return index < 0 ? panel : { ...panel, active: index };
}

/**
 * The panel without the tab `id`. The tab after it becomes active (the one before it when it was the last); closing
 * the last tab closes the panel.
 */
export function closeTab(panel: PanelState, id: string): PanelState {
  const index = panel.tabs.findIndex((tab) => tabId(tab) === id);
  if (index < 0) {
    return panel;
  }
  const tabs = panel.tabs.filter((_, at) => at !== index);
  if (tabs.length === 0) {
    return closedPanel;
  }
  const active =
    panel.active > index || (panel.active === index && index === tabs.length)
      ? panel.active - 1
      : panel.active;
  return { open: true, tabs, active: Math.min(active, tabs.length - 1) };
}
