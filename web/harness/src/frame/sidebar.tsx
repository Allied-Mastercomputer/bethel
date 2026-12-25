import { PlusIcon, SearchIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import { IconButton } from "@allied/ui/icon-button";
import { Sidebar as SidebarColumn, SidebarFooter, SidebarSection } from "@allied/ui/sidebar";
import { SidebarPrimary, SidebarStatus } from "@allied/ui/workspace-shell";
import { useI18n } from "../i18n/i18n-context";
import type { SidebarMode } from "./layout-store";
import { NavEntry } from "./nav-entry";
import { SidebarToggle } from "./sidebar-toggle";
import { WorkspaceSwitcher } from "./workspace-switcher";
import {
  useHarness,
  type NavItem,
  type SidebarStatusInfo,
  type WorkspaceSwitchInfo,
} from "../harness/harness-context";

const noCount = () => 0;
const noSwitch = (): WorkspaceSwitchInfo | null => null;
const noStatus = (): SidebarStatusInfo | null => null;

/** A navigation entry of the app, with its own count. */
function AppEntry({
  item,
  rail,
  onNavigate,
}: {
  readonly item: NavItem;
  readonly rail: boolean;
  readonly onNavigate: (() => void) | undefined;
}) {
  const { t } = useI18n();
  const count = (item.useCount ?? noCount)();
  return (
    <NavEntry
      to={item.to}
      end={item.end}
      label={t(item.label)}
      icon={item.icon}
      count={count}
      rail={rail}
      onNavigate={onNavigate}
    />
  );
}

/**
 * The sidebar, on the shared workspace shell: the open workspace (or the wordmark) and the collapse control, New
 * session with the command palette beside it, the main entries with their counts, the session tree (`tree`), the
 * app's status card and the footer entries (settings) at the bottom. On the rail only icons show, each with a tooltip.
 */
export function Sidebar({
  mode,
  tree,
  onNavigate,
  onToggle,
  onOpenPalette,
}: {
  readonly mode: SidebarMode;
  readonly tree?: ReactNode;
  /** Runs after a link is followed (the drawer closes). */
  readonly onNavigate?: (() => void) | undefined;
  /** The collapse control; absent in the drawer. */
  readonly onToggle?: (() => void) | undefined;
  /** Opens the command palette; the search button shows only with it. */
  readonly onOpenPalette?: (() => void) | undefined;
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const rail = mode === "rail";
  const {
    useNav,
    brand,
    sessionWords,
    sidebarActions,
    useWorkspaceSwitch = noSwitch,
    useSidebarStatus = noStatus,
  } = useHarness();
  const startLabel = t(sessionWords?.start ?? "sidebar.newSession");
  const nav = useNav();
  const workspace = useWorkspaceSwitch();
  const status = useSidebarStatus();
  const follow = (action: () => void) => () => {
    onNavigate?.();
    action();
  };
  const entries = (footer: boolean) =>
    nav.items
      .filter((item) => (item.footer ?? false) === footer)
      .map((item) => <AppEntry key={item.to} item={item} rail={rail} onNavigate={onNavigate} />);
  const newSession = follow(() => void navigate("/sessions/new"));

  return (
    <SidebarColumn aria-label={t("nav.label")} className="w-full">
      <div className="flex h-shell-header shrink-0 items-center justify-center gap-inline-gap">
        {!rail && (
          <div className="min-w-0 flex-1">
            {workspace ? (
              <WorkspaceSwitcher workspace={{ ...workspace, mark: workspace.mark ?? brand }} onNavigate={onNavigate} />
            ) : (
              <div className="px-inset">{brand}</div>
            )}
          </div>
        )}
        {onToggle && <SidebarToggle rail={rail} onToggle={onToggle} />}
      </div>
      {rail ? (
        <IconButton label={startLabel} variant="outline" className="self-center" onClick={newSession}>
          <PlusIcon aria-hidden />
        </IconButton>
      ) : (
        <SidebarPrimary label={startLabel} onClick={newSession}>
          {sidebarActions}
          {onOpenPalette && (
            <IconButton label={t("palette.open")} variant="secondary" size="icon-sm" onClick={follow(onOpenPalette)}>
              <SearchIcon aria-hidden />
            </IconButton>
          )}
        </SidebarPrimary>
      )}
      <SidebarSection {...(rail || nav.title === undefined ? {} : { title: nav.title })}>{entries(false)}</SidebarSection>
      <div className="min-h-0 flex-1 overflow-y-auto">{!rail && tree}</div>
      <SidebarFooter>
        {!rail && status && (
          <SidebarStatus title={status.title} detail={status.detail} onClick={status.onSelect && follow(status.onSelect)}>
            {status.indicator}
          </SidebarStatus>
        )}
        <SidebarSection>{entries(true)}</SidebarSection>
      </SidebarFooter>
    </SidebarColumn>
  );
}
