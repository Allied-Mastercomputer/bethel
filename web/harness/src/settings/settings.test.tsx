import { screen, waitFor, within } from "@testing-library/react";
import { CpuIcon } from "lucide-react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderRoutes, type Setting } from "../../test/render-routes";
import { AppFrame } from "../frame/app-frame";
import { PageCrumbs } from "../frame/page-crumbs";
import { settingsRoutes } from "./routes";

vi.mock("../panel/use-panel", () => ({ usePanel: () => ({ state: { open: false }, toggle: () => undefined }) }));

/** The app frame with a workspace page and the settings, at a width where the sidebar is expanded. */
function app(path: string, config: Setting["config"] = {}) {
  return renderRoutes(
    [
      {
        path: "/",
        Component: AppFrame,
        children: [
          {
            path: "pages/one",
            element: <PageCrumbs crumbs={[{ label: "Pages", to: "/pages" }, { label: "Page one" }]} />,
          },
          { path: "pages", element: <p>All pages</p> },
          ...settingsRoutes([{ path: "own", element: <p>A page of the app</p> }]),
        ],
      },
    ],
    path,
    { config },
  );
}

beforeEach(() => {
  vi.mocked(matchMedia).mockImplementation(
    (query) => ({ matches: true, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as never,
  );
});

describe("the settings", () => {
  it("bring their own sidebar, whose way back leads to the page left", async () => {
    const { user, router } = app("/pages/one?part=2", {
      useNav: () => ({ items: [{ to: "/settings", label: "settings.title", icon: CpuIcon, footer: true }] }),
      useWorkspaceSwitch: () => ({ title: "Handbook", onSelect: () => undefined }),
    });
    await user.click(screen.getByRole("link", { name: "Settings" }));
    const sidebar = await screen.findByRole("navigation", { name: "Settings" });
    await waitFor(() => {
      expect(within(sidebar).getByRole("link", { name: "Appearance" })).toHaveAttribute("aria-current", "page");
    });
    expect(screen.queryByRole("button", { name: "New session" })).toBeNull();
    await user.click(within(sidebar).getByRole("link", { name: "Shortcuts" }));
    await user.click(within(sidebar).getByRole("button", { name: "Back to Handbook" }));
    expect(router.state.location).toMatchObject({ pathname: "/pages/one", search: "?part=2" });
    expect(screen.getByRole("button", { name: "New session" })).toBeVisible();
  });

  it("list the groups the app gives after the app's own pages", async () => {
    app("/settings/own", {
      useSettingsGroups: () => [{ title: "Handbook", pages: [{ to: "/settings/own", label: "Sources", icon: CpuIcon }] }],
    });
    expect(await screen.findByText("A page of the app")).toBeVisible();
    expect(screen.getByRole("link", { name: "Sources" })).toHaveAttribute("aria-current", "page");
  });

  it("change the look, naming the app's own themes", async () => {
    const { user, updateAppearance } = app("/settings/appearance", {
      useThemeName: () => (theme) => (theme === "own" ? "Night ink" : theme),
    });
    await user.click(await screen.findByRole("radio", { name: "Night ink" }));
    expect(updateAppearance).toHaveBeenLastCalledWith({ theme: "own" });
    await user.click(screen.getByRole("radio", { name: "Compact" }));
    expect(updateAppearance).toHaveBeenLastCalledWith({ density: "compact" });
  });

  it("show every key of the app", async () => {
    app("/settings/shortcuts");
    const row = (await screen.findByText("Search and commands")).closest("[data-slot=settings-row]");
    expect(row).toHaveTextContent("CtrlK");
  });
});

describe("the breadcrumbs of a page", () => {
  it("stand in the header and follow their links inside the app", async () => {
    const { user, router } = app("/pages/one");
    const trail = await screen.findByRole("navigation", { name: "Where you are" });
    expect(within(trail).getByText("Page one")).toHaveAttribute("aria-current", "page");
    await user.click(within(trail).getByRole("link", { name: "Pages" }));
    expect(router.state.location.pathname).toBe("/pages");
  });
});
