import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Outlet, useNavigate } from "react-router";
import { RecentSessions } from "../sessions/index";
import { useI18n } from "../i18n/i18n-context";
import { useHotkey } from "../lib/keybindings";
import { RightPanel } from "../panel/right-panel";
import { usePanel } from "../panel/use-panel";
import { Sheet, SheetContent, SheetTitle } from "@allied/ui/web/sheet";
import { CommandPalette } from "./command-palette";
import {
  createLayoutStore,
  LayoutContext,
  sidebarMode,
  useLayout,
  useLayoutStore,
  type SidebarMode,
} from "./layout-store";
import { useRouteSidebar } from "./frame-sidebar";
import { readFrameSizes } from "./frame-sizes";
import { ActionSlotContext } from "./page-actions";
import { CrumbSlotContext } from "./page-crumbs";
import { ResizeHandle } from "./resize-handle";
import { ReturnPathContext, useTrackedReturnPath } from "./return-path";
import { ShellHeader } from "./shell-header";
import { Sidebar } from "./sidebar";

/**
 * The frame around every page: the sidebar on the frame itself (a drawer below 768 px, a rail or expanded above), and
 * one floating panel with the header, the page and the right panel. A route's `handle` may bring a sidebar of its own
 * (`FrameRouteHandle`). CSS sizes the columns from the layout store's custom properties; only the resize handles
 * measure.
 */
export function AppFrame() {
  const [store] = useState(() =>
    createLayoutStore(localStorage, (query) => matchMedia(query), readFrameSizes()),
  );
  return (
    <LayoutContext.Provider value={store}>
      <FrameBody />
    </LayoutContext.Provider>
  );
}

function FrameBody() {
  const { t } = useI18n();
  const store = useLayoutStore();
  const layout = useLayout();
  const panel = usePanel();
  const navigate = useNavigate();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [crumbSlot, setCrumbSlot] = useState<HTMLElement | null>(null);
  const [actionSlot, setActionSlot] = useState<HTMLElement | null>(null);
  const returnPath = useTrackedReturnPath(useRouteSidebar() === undefined);
  const mode = sidebarMode(layout);
  const narrow = layout.viewport === "narrow";
  const panelOpen = panel.state.open;
  const panelMode = !panelOpen ? "closed" : narrow || layout.panelFullscreen ? "full" : "push";
  const openPalette = () => {
    setPaletteOpen(true);
  };

  useHotkey("newSession", () => void navigate("/sessions/new"));
  useHotkey("settings", () => void navigate("/settings"));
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
    <ReturnPathContext.Provider value={returnPath}>
      <div
        className="app-frame bg-surface-sunken pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] text-text-primary"
        data-sidebar={mode}
        data-panel={panelMode}
        style={style}
      >
        {mode !== "drawer" && (
          <aside aria-label={t("sidebar.label")} className="frame-sidebar relative pt-[env(safe-area-inset-top)]">
            <FrameSidebar mode={mode} onToggle={store.toggleSidebar} onOpenPalette={openPalette} />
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
        <div className="frame-surface bg-surface-ground">
          <div className="frame-main flex min-w-0 flex-col">
            <ShellHeader
              sidebarMode={mode}
              panelOpen={panel.available ? panelOpen : undefined}
              crumbSlot={setCrumbSlot}
              actionSlot={setActionSlot}
              onOpenNavigation={() => {
                store.setDrawer(true);
              }}
              onOpenPalette={openPalette}
              onTogglePanel={panel.toggle}
            />
            <main data-scroller="" className="relative flex min-h-0 flex-1 flex-col overflow-y-auto">
              <CrumbSlotContext.Provider value={crumbSlot}>
                <ActionSlotContext.Provider value={actionSlot}>
                  <Outlet />
                </ActionSlotContext.Provider>
              </CrumbSlotContext.Provider>
            </main>
          </div>
          {panelOpen && (
            <div className="frame-panel border-l border-line-subtle bg-surface-ground">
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
        </div>
        <Sheet open={narrow && layout.drawerOpen} onOpenChange={store.setDrawer}>
          <SheetContent
            side="left"
            closeLabel={t("overlay.close")}
            aria-describedby={undefined}
            className="w-(--frame-sidebar-width) max-w-full gap-0 bg-surface-sunken p-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
          >
            <SheetTitle className="sr-only">{t("sidebar.label")}</SheetTitle>
            <FrameSidebar
              mode="drawer"
              onNavigate={() => {
                store.setDrawer(false);
              }}
              onOpenPalette={openPalette}
            />
          </SheetContent>
        </Sheet>
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      </div>
    </ReturnPathContext.Provider>
  );
}

/** The sidebar of the open route: the one its `handle` brings, else the app's own with the session tree. */
function FrameSidebar({
  mode,
  onNavigate,
  onToggle,
  onOpenPalette,
}: {
  readonly mode: SidebarMode;
  readonly onNavigate?: () => void;
  readonly onToggle?: () => void;
  readonly onOpenPalette: () => void;
}) {
  const RouteSidebar = useRouteSidebar();
  if (RouteSidebar !== undefined) {
    return <RouteSidebar mode={mode} onNavigate={onNavigate} onToggle={onToggle} />;
  }
  return (
    <Sidebar
      mode={mode}
      onNavigate={onNavigate}
      onToggle={onToggle}
      onOpenPalette={onOpenPalette}
      tree={<RecentSessions onNavigate={onNavigate} />}
    />
  );
}