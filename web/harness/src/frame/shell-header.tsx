import { MenuIcon, PanelRightIcon, SearchIcon } from "lucide-react";
import { ShellHeader as HeaderRow } from "@allied/ui/app-shell";
import { IconButton } from "@allied/ui/icon-button";
import { useHarness } from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";
import { formatBinding, keybindings } from "../lib/keybindings";
import { ConnectionBadge } from "./connection-badge";
import type { SidebarMode } from "./layout-store";

/**
 * The bar above the main column: the drawer button below 768 px, the open page's breadcrumbs (the page puts them in
 * `crumbSlot`), the connection state, the palette, the app's header items and the side panel's toggle.
 */
export function ShellHeader({
  sidebarMode,
  panelOpen,
  crumbSlot,
  onOpenNavigation,
  onOpenPalette,
  onTogglePanel,
}: {
  readonly sidebarMode: SidebarMode;
  readonly panelOpen: boolean;
  /** Takes the element the breadcrumbs go in. */
  readonly crumbSlot: (element: HTMLElement | null) => void;
  readonly onOpenNavigation: () => void;
  readonly onOpenPalette: () => void;
  readonly onTogglePanel: () => void;
}) {
  const { t } = useI18n();
  const { headerItems } = useHarness();
  return (
    <HeaderRow className="sticky top-0 z-40 bg-surface-ground">
      {sidebarMode === "drawer" && (
        <IconButton label={t("nav.open")} onClick={onOpenNavigation}>
          <MenuIcon aria-hidden />
        </IconButton>
      )}
      <div ref={crumbSlot} className="min-w-0 flex-1 overflow-hidden" />
      <div className="flex shrink-0 items-center gap-inline-gap">
        <ConnectionBadge />
        <IconButton label={t("palette.open")} onClick={onOpenPalette}>
          <SearchIcon aria-hidden />
        </IconButton>
        {headerItems}
        <IconButton
          label={`${t("panel.toggle")} (${formatBinding(keybindings.togglePanel)})`}
          aria-pressed={panelOpen}
          data-panel-toggle=""
          onClick={onTogglePanel}
        >
          <PanelRightIcon aria-hidden />
        </IconButton>
      </div>
    </HeaderRow>
  );
}
