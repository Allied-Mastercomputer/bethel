import { cva } from "class-variance-authority";
import { PanelLeftCloseIcon, PanelLeftOpenIcon, PlusIcon, SearchIcon } from "lucide-react";
import { useId, type ReactNode } from "react";
import { NavLink, useMatch, useNavigate } from "react-router";
import { useI18n } from "../i18n/i18n-context";
import { cn } from "@allied/ui/cn";
import { IconButton } from "@allied/ui/icon-button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@allied/ui/tooltip";
import { SidebarPrimary, SidebarStatus, WorkspaceSwitch } from "@allied/ui/workspace-shell";
import type { SidebarMode } from "./layout-store";
import {
  useHarness,
  type NavItem,
  type SidebarStatusInfo,
  type WorkspaceSwitchInfo,
} from "../harness/harness-context";

const linkVariants = cva(
  "relative flex h-(--spacing-control-height) items-center gap-stack-gap rounded-control text-label transition-colors ease-fade outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-icon [&_svg]:shrink-0",
  {
    variants: {
      active: {
        true: "bg-surface-active text-foreground",
        false:
          "text-text-secondary [@media(hover:hover)]:hover:bg-sidebar-accent [@media(hover:hover)]:hover:text-sidebar-accent-foreground",
      },
      rail: { true: "justify-center px-0", false: "px-(--spacing-padding-y)" },
    },
  },
);

const noCount = () => 0;
const noSwitch = (): WorkspaceSwitchInfo | null => null;
const noStatus = (): SidebarStatusInfo | null => null;

function NavEntry({
  item,
  rail,
  onNavigate,
}: {
  readonly item: NavItem;
  readonly rail: boolean;
  readonly onNavigate?: (() => void) | undefined;
}) {
  const { t } = useI18n();
  const count = (item.useCount ?? noCount)();
  const describedBy = useId();
  const label = t(item.label);
  const Icon = item.icon;
  const active = useMatch({ path: item.to, end: item.end ?? false }) !== null;
  const link = (
    <NavLink
      to={item.to}
      end={item.end ?? false}
      onClick={onNavigate}
      aria-describedby={count > 0 ? describedBy : undefined}
      className={linkVariants({ active, rail })}
    >
      <Icon aria-hidden />
      {rail ? <span className="sr-only">{label}</span> : label}
      {count > 0 && (
        <span
          aria-hidden
          className={cn(
            "rounded-pill bg-primary px-inset text-caption text-primary-foreground tabular-nums",
            rail ? "absolute top-inset-tight right-inset-tight min-w-icon text-center" : "ml-auto",
          )}
        >
          {count}
        </span>
      )}
      {count > 0 && (
        <span id={describedBy} hidden>
          {t("sidebar.waiting", { count })}
        </span>
      )}
    </NavLink>
  );
  if (!rail) {
    return link;
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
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
  readonly onNavigate?: () => void;
  /** The collapse control; absent in the drawer. */
  readonly onToggle?: () => void;
  /** Opens the command palette; the search button shows only with it. */
  readonly onOpenPalette?: () => void;
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const rail = mode === "rail";
  const { nav, brand, useWorkspaceSwitch = noSwitch, useSidebarStatus = noStatus } = useHarness();
  const workspace = useWorkspaceSwitch();
  const status = useSidebarStatus();
  const follow = (action: () => void) => () => {
    onNavigate?.();
    action();
  };
  const main = nav.filter((item) => item.footer !== true);
  const footer = nav.filter((item) => item.footer === true);
  const newSession = () => {
    onNavigate?.();
    void navigate("/?new=1");
  };

  return (
    <div className={cn("flex h-full min-h-0 flex-col gap-section-gap", rail ? "items-stretch px-item-padding-x" : "px-padding-x")}>
      <div className={cn("flex h-control-lg shrink-0 items-center gap-row-gap", rail && "justify-center")}>
        {!rail &&
          (workspace ? (
            <WorkspaceSwitch
              title={workspace.title}
              detail={workspace.detail}
              label={t("sidebar.switchWorkspace")}
              onClick={follow(workspace.onSelect)}
              className="min-w-0 flex-1 px-0"
            >
              {workspace.mark ?? brand}
            </WorkspaceSwitch>
          ) : (
            brand
          ))}
        {onToggle && (
          <IconButton
            label={rail ? t("sidebar.expand") : t("sidebar.collapse")}
            className={cn(!rail && !workspace && "ml-auto")}
            onClick={onToggle}
          >
            {rail ? <PanelLeftOpenIcon aria-hidden /> : <PanelLeftCloseIcon aria-hidden />}
          </IconButton>
        )}
      </div>
      {rail ? (
        <IconButton
          label={t("sidebar.newSession")}
          variant="outline"
          className="self-center"
          onClick={newSession}
        >
          <PlusIcon aria-hidden />
        </IconButton>
      ) : (
        <SidebarPrimary label={t("sidebar.newSession")} onClick={newSession} className="px-0">
          {onOpenPalette && (
            <IconButton label={t("palette.open")} variant="secondary" size="icon-sm" onClick={follow(onOpenPalette)}>
              <SearchIcon aria-hidden />
            </IconButton>
          )}
        </SidebarPrimary>
      )}
      <nav aria-label={t("nav.label")} className="flex flex-col gap-inline-gap">
        {main.map((item) => (
          <NavEntry key={item.to} item={item} rail={rail} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className="min-h-0 flex-1 overflow-y-auto">{!rail && tree}</div>
      {!rail && status && (
        <SidebarStatus
          title={status.title}
          detail={status.detail}
          onClick={status.onSelect && follow(status.onSelect)}
          className="mx-0 mb-0"
        >
          {status.indicator}
        </SidebarStatus>
      )}
      <nav
        aria-label={t("sidebar.footer")}
        className="flex shrink-0 flex-col gap-inline-gap border-t pt-inset pb-inset-wide"
      >
        {footer.map((item) => (
          <NavEntry key={item.to} item={item} rail={rail} onNavigate={onNavigate} />
        ))}
      </nav>
    </div>
  );
}
