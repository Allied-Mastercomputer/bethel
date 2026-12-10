import { describe, expect, it } from "vitest";
import {
  closeTab,
  formatTabs,
  openTab,
  readPanel,
  tabId,
  writePanel,
  type PanelState,
} from "./panel-state";

const any = () => true;

describe("panel state", () => {
  it("round-trips tabs through the address, parameters with commas and colons included", () => {
    const panel: PanelState = {
      open: true,
      tabs: [
        { kind: "chapter", param: "rain-city/12" },
        { kind: "file", param: "rain-city/setting/a,b:c.md" },
      ],
      active: 1,
    };
    const search = writePanel(new URLSearchParams("q=rain"), panel);
    expect(search.get("q")).toBe("rain");
    expect(readPanel(new URLSearchParams(search.toString()), any)).toEqual(panel);
  });

  it("reads an empty value as an open panel without tabs, and no value as closed", () => {
    expect(readPanel(new URLSearchParams("panel="), any)).toEqual({
      open: true,
      tabs: [],
      active: 0,
    });
    expect(readPanel(new URLSearchParams(""), any).open).toBe(false);
  });

  it("drops unknown kinds, malformed items and repeats, and clamps the active index", () => {
    const value = `${formatTabs([{ kind: "chapter", param: "1" }])},nonsense,:x,Bad:1,ghost:2,chapter:1,run:%E0`;
    const known = (tab: { kind: string }) => tab.kind !== "ghost";
    const panel = readPanel(new URLSearchParams({ panel: value, active: "9" }), known);
    expect(panel.tabs).toEqual([{ kind: "chapter", param: "1" }]);
    expect(panel.active).toBe(0);
  });

  it("opens a new tab at the end and focuses one that is open already", () => {
    const one = openTab({ open: false, tabs: [], active: 0 }, { kind: "chapter", param: "1" });
    const two = openTab(one, { kind: "file", param: "a.md" });
    expect(two.active).toBe(1);
    expect(openTab(two, { kind: "chapter", param: "1" })).toEqual({ ...two, active: 0 });
  });

  it("moves the focus when the active tab closes and closes the panel with the last tab", () => {
    const tabs = [
      { kind: "chapter", param: "1" },
      { kind: "chapter", param: "2" },
      { kind: "chapter", param: "3" },
    ];
    const panel: PanelState = { open: true, tabs, active: 2 };
    expect(closeTab(panel, tabId({ kind: "chapter", param: "3" })).active).toBe(1);
    expect(closeTab({ ...panel, active: 1 }, tabId({ kind: "chapter", param: "2" })).active).toBe(
      1,
    );
    expect(closeTab({ ...panel, active: 2 }, tabId({ kind: "chapter", param: "1" })).active).toBe(
      1,
    );
    const last: PanelState = { open: true, tabs: [{ kind: "run", param: "r1" }], active: 0 };
    expect(closeTab(last, "run:r1").open).toBe(false);
  });
});
