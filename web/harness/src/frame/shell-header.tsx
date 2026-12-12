import { MenuIcon, PanelRightIcon, SearchIcon } from "lucide-react";
import { useI18n } from "../i18n/i18n-context";
import { formatBinding, keybindings } from "../lib/keybindings";
import { IconButton } from "@allied/ui/icon-button";
import { ConnectionBadge } from "./connection-badge";
import { useHarness } from "../harness/harness-context";
import type { SidebarMode } from "./layout-store";

/**
 * The bar above the main column: the drawer button and the app's wordmark below 768 px, the connection state, the
 * palette, the app's header items (notifications, display settings) and the side panel's toggle.
 */
export function ShellHeader({
  sidebarMode,
  panelOpen,
  onOpenNavigation,
  onOpenPalette,
  onTogglePanel,
}: {
  readonly sidebarMode: SidebarMode;
  readonly panelOpen: boolean;
  readonly onOpenNavigation: () => void;
  readonly onOpenPalette: () => void;
  readonly onTogglePanel: () => void;
}) {
  const { t } = useI18n();
  const { brand, headerItems } = useHarness();
  const drawer = sidebarMode === "drawer";
  return (
    <header className="sticky top-0 z-40 flex h-header-height items-center gap-row-gap border-b bg-background/95 px-(--spacing-padding-x) backdrop-blur">
      {drawer && (
        <>
          <IconButton label={t("nav.open")} onClick={onOpenNavigation}>
            <MenuIcon aria-hidden />
          </IconButton>
          <div className="hidden min-[480px]:block">
            {brand}
          </div>
        </>
      )}
      <div className="ml-auto flex items-center gap-inline-gap sm:gap-row-gap">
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
    </header>
  );
}
