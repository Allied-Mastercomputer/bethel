import { harnessCatalogs } from "../i18n/catalogs";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@allied/ui/tooltip";
import { HarnessContext, type HarnessConfig } from "../harness/harness-context";
import { I18nProvider } from "../i18n/i18n-provider";
import { Sidebar } from "./sidebar";

function setup(extra: Partial<HarnessConfig>, onOpenPalette?: () => void) {
  const config: HarnessConfig = {
    useNav: () => ({ items: [] }),
    brand: <span>The brand</span>,
    useWorkspaces: () => [],
    sessionRowMenu: [],
    ...extra,
  };
  const wrap = (node: ReactNode) => (
    <I18nProvider catalogs={harnessCatalogs}>
      <HarnessContext.Provider value={config}>
        <TooltipProvider>
          <MemoryRouter>{node}</MemoryRouter>
        </TooltipProvider>
      </HarnessContext.Provider>
    </I18nProvider>
  );
  render(wrap(<Sidebar mode="expanded" {...(onOpenPalette ? { onOpenPalette } : {})} />));
  return userEvent.setup();
}

describe("Sidebar", () => {
  it("shows the brand when the app gives no workspace", () => {
    setup({});
    expect(screen.getByText("The brand")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Switch workspace/ })).toBeNull();
  });

  it("opens the list of workspaces from the open workspace's row", async () => {
    const onSelect = vi.fn();
    const user = setup({ useWorkspaceSwitch: () => ({ title: "First workspace", detail: "12 pages", onSelect }) });
    const row = screen.getByRole("button", { name: /Switch workspace/ });
    expect(row).toHaveTextContent("First workspace");
    expect(row).toHaveTextContent("12 pages");
    await user.click(row);
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it("opens the app's list of workspaces in place, also by its key", async () => {
    const onSelect = vi.fn();
    const user = setup({
      useWorkspaceSwitch: () => ({
        title: "First workspace",
        menu: {
          title: "Workspaces",
          searchPlaceholder: "Find a workspace",
          emptyLabel: "None",
          groups: [{ label: "Recent", entries: [{ title: "Second workspace", detail: "/work/second", onSelect }] }],
          actions: [],
        },
      }),
    });
    await user.keyboard("{Control>}o{/Control}");
    await user.type(screen.getByRole("searchbox", { name: "Find a workspace" }), "second");
    await user.click(screen.getByRole("button", { name: /Second workspace/ }));
    expect(onSelect).toHaveBeenCalledOnce();
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("puts the command palette beside New session", async () => {
    const onOpenPalette = vi.fn();
    const user = setup({}, onOpenPalette);
    expect(screen.getByRole("button", { name: "New session" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open the command palette" }));
    expect(onOpenPalette).toHaveBeenCalledOnce();
  });

  it("shows the app's status card, which follows its link", async () => {
    const onSelect = vi.fn();
    const user = setup({ useSidebarStatus: () => ({ title: "Waiting for you", detail: "One question.", onSelect }) });
    const card = screen.getByRole("button", { name: /Waiting for you/ });
    expect(card).toHaveTextContent("One question.");
    await user.click(card);
    expect(onSelect).toHaveBeenCalledOnce();
  });
});