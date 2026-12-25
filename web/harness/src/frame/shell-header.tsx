import { ShellHeader as HeaderRow } from "@allied/ui/web/app-shell";
import { IconButton } from "@allied/ui/icon-button";
import { MenuIcon, PanelRightIcon, SearchIcon } from "lucide-react";
import { useI18n } from "../i18n/i18n-context";
import { formatBinding, keybindings } from "../lib/keybindings";
import { ConnectionBadge } from "./connection-badge";
import type { SidebarMode } from "./layout-store";

type Slot = (element: HTMLElement | null) => void;

/**
 * The bar above the page: where it sits (`crumbSlot`) and what it offers (`actionSlot`), both filled by the page, then
 * the side panel's toggle where the page has one. The navigation and the search show here only while the sidebar
 * does not hold them, and the connection only while it is not there.
 */
export function ShellHeader({
  sidebarMode,
  panelOpen,
  crumbSlot,
  actionSlot,
  onOpenNavigation,
  onOpenPalette,
  onTogglePanel,
}: {
  readonly sidebarMode: SidebarMode;
  /** Whether the side panel is open; absent on a page that has nothing to show in it. */
  readonly panelOpen: boolean | undefined;
  readonly crumbSlot: Slot;
  readonly actionSlot: Slot;
  readonly onOpenNavigation: () => void;
  readonly onOpenPalette: () => void;
  readonly onTogglePanel: () => void;
}) {
  const { t } = useI18n();
  return (
    <HeaderRow>
      {sidebarMode === "drawer" && (
        <IconButton size="icon-sm" label={t("nav.open")} onClick={onOpenNavigation}>
          <MenuIcon aria-hidden />
        </IconButton>
      )}
      <div ref={crumbSlot} className="min-w-0 flex-1 overflow-hidden" />
      <div className="flex shrink-0 items-center gap-inline-gap">
        <ConnectionBadge />
        <div ref={actionSlot} className="flex items-center gap-inline-gap empty:hidden" />
        {sidebarMode !== "expanded" && (
          <IconButton size="icon-sm" label={t("palette.open")} onClick={onOpenPalette}>
            <SearchIcon aria-hidden />
          </IconButton>
        )}
        {panelOpen !== undefined && (
          <IconButton
            size="icon-sm"
            label={`${t("panel.toggle")} (${formatBinding(keybindings.togglePanel)})`}
            aria-pressed={panelOpen}
            data-panel-toggle=""
            onClick={onTogglePanel}
          >
            <PanelRightIcon aria-hidden />
          </IconButton>
        )}
      </div>
    </HeaderRow>
  );
}