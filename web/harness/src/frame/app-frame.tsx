import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Outlet, useNavigate } from "react-router";
import { SessionTree } from "../sessions/index";
import { useI18n } from "../i18n/i18n-context";
import { useHotkey } from "../lib/keybindings";
import { RightPanel } from "../panel/right-panel";
import { usePanel } from "../panel/use-panel";
import { Sheet, SheetContent, SheetTitle } from "@allied/ui/sheet";
import { useHarness } from "../harness/harness-context";
import { CommandPalette } from "./command-palette";
import {
  createLayoutStore,
  LayoutContext,
  sidebarMode,
  useLayout,
  useLayoutStore,
} from "./layout-store";
import { readFrameSizes } from "./frame-sizes";
import { ResizeHandle } from "./resize-handle";
import { ShellHeader } from "./shell-header";
import { Sidebar } from "./sidebar";

/**
 * The frame around every page: the sidebar (a drawer below 768 px, a rail or expanded above), the main column with
 * the header, and the right panel (pushing the main column, or fullscreen). CSS sizes the columns from the layout
 * store's custom properties; only the resize handles measure.
 */
export function AppFrame() {
  const [store] = useState(() =>
    createLayoutStore(localStorage, (query) => matchMedia(query), readFrameSizes()),
  );
  return (
    <LayoutContext value={store}>
      <FrameBody />
    </LayoutContext>
  );
}

function FrameBody() {
  const { t } = useI18n();
  const { sessionRowMenu } = useHarness();
  const store = useLayoutStore();
  const layout = useLayout();
  const panel = usePanel();
  const navigate = useNavigate();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const mode = sidebarMode(layout);
  const narrow = layout.viewport === "narrow";
  const panelOpen = panel.state.open;
  const panelMode = !panelOpen ? "closed" : narrow || layout.panelFullscreen ? "full" : "push";

  useHotkey("newSession", () => void navigate("/?new=1"));
  useHotkey("toggleSidebar", store.toggleSidebar);
  useHotkey("togglePanel", panel.toggle);
  useEffect(() => {
    if (panelOpen) {
      store.panelOpened(window.innerWidth);
    }
  }, [panelOpen, store]);
  // Focus goes back to the panel toggle when the panel closes with the focus inside it (it would fall to the body).
  const wasOpen = useRef(panelOpen);
  useEffect(() => {
    if (wasOpen.current && !panelOpen && document.activeElement === document.body) {
      document.querySelector<HTMLElement>("[data-panel-toggle]")?.focus();
    }
    wasOpen.current = panelOpen;
  }, [panelOpen]);

  const { sizes } = store;
  const firstWidth = window.innerWidth * sizes.panelFirstShare;
  const panelMax = Math.max(window.innerWidth * sizes.panelMaxShare, sizes.panelMin);
  const style = {
    "--frame-sidebar-width": `${String(layout.sidebarWidth)}px`,
    "--frame-panel-width":
      layout.panelWidth === null ? `${String(firstWidth)}px` : `${String(layout.panelWidth)}px`,
  } as CSSProperties;

  return (
    <div
      className="app-frame pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]"
      data-sidebar={mode}
      data-panel={panelMode}
      style={style}
    >
      {mode !== "drawer" && (
        <aside
          aria-label={t("sidebar.label")}
          className="frame-sidebar relative border-r border-sidebar-border bg-sidebar pt-[env(safe-area-inset-top)] text-sidebar-foreground"
        >
          <Sidebar
            mode={mode}
            onToggle={store.toggleSidebar}
            onOpenPalette={() => {
              setPaletteOpen(true);
            }}
            tree={<SessionTree menu={sessionRowMenu} />}
          />
          {mode === "expanded" && (
            <ResizeHandle
              label={t("sidebar.resize")}
              value={layout.sidebarWidth}
              min={sizes.sidebarMin}
              max={sizes.sidebarMax}
              edge="end"
              onResize={(width) => {
                store.setSidebarWidth(width, false);
              }}
              onCommit={() => {
                store.setSidebarWidth(store.get().sidebarWidth, true);
              }}
            />
          )}
        </aside>
      )}
      <div className="frame-main flex min-w-0 flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <ShellHeader
          sidebarMode={mode}
          panelOpen={panelOpen}
          onOpenNavigation={() => {
            store.setDrawer(true);
          }}
          onOpenPalette={() => {
            setPaletteOpen(true);
          }}
          onTogglePanel={panel.toggle}
        />
        <main className="flex flex-1 flex-col">
          <Outlet />
        </main>
      </div>
      {panelOpen && (
        <div className="frame-panel border-l bg-background pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
          {panelMode === "push" && (
            <ResizeHandle
              label={t("panel.resize")}
              value={layout.panelWidth ?? firstWidth}
              min={sizes.panelMin}
              max={panelMax}
              edge="start"
              onResize={(width) => {
                store.setPanelWidth(width, false);
              }}
              onCommit={() => {
                store.setPanelWidth(store.get().panelWidth ?? sizes.panelMin, true);
              }}
            />
          )}
          <RightPanel
            fullscreen={panelMode === "full"}
            canLeaveFullscreen={!narrow}
            onToggleFullscreen={() => {
              store.setPanelFullscreen(!layout.panelFullscreen);
            }}
          />
        </div>
      )}
      <Sheet open={narrow && layout.drawerOpen} onOpenChange={store.setDrawer}>
        <SheetContent
          side="left"
          closeLabel={t("overlay.close")}
          aria-describedby={undefined}
          className="w-(--frame-sidebar-width) max-w-full gap-0 bg-sidebar p-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-sidebar-foreground"
        >
          <SheetTitle className="sr-only">{t("sidebar.label")}</SheetTitle>
          <Sidebar
            mode="drawer"
            tree={
              <SessionTree
                menu={sessionRowMenu}
                onNavigate={() => {
                  store.setDrawer(false);
                }}
              />
            }
            onNavigate={() => {
              store.setDrawer(false);
            }}
            onOpenPalette={() => {
              setPaletteOpen(true);
            }}
          />
        </SheetContent>
      </Sheet>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
}
