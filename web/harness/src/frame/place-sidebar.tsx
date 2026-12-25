import { IconButton } from "@allied/ui/icon-button";
import { Sidebar, SidebarSection } from "@allied/ui/sidebar";
import { BackLink } from "@allied/ui/workspace-shell";
import { ArrowLeftIcon } from "lucide-react";
import { useNavigate } from "react-router";
import { useHarness, type SettingsGroup, type WorkspaceSwitchInfo } from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";
import type { FrameSidebarProps } from "./frame-sidebar";
import { NavEntry } from "./nav-entry";
import { useReturnPath } from "./return-path";
import { SidebarToggle } from "./sidebar-toggle";

const noSwitch = (): WorkspaceSwitchInfo | null => null;

/** The sidebar of a place outside the workspace (the settings, the jobs): the way back, then its pages by group. */
export function PlaceSidebar({
  label,
  groups,
  mode,
  onNavigate,
  onToggle,
}: FrameSidebarProps & { readonly label: string; readonly groups: readonly SettingsGroup[] }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { useWorkspaceSwitch = noSwitch } = useHarness();
  const workspace = useWorkspaceSwitch();
  const returnPath = useReturnPath();
  const rail = mode === "rail";
  const back = workspace === null ? t("settings.back") : t("settings.backTo", { name: workspace.title });
  const leave = () => {
    onNavigate?.();
    void navigate(returnPath);
  };
  return (
    <Sidebar aria-label={label} className="w-full">
      <div className="flex h-shell-header shrink-0 items-center justify-between gap-inline-gap">
        {!rail && <BackLink label={back} onClick={leave} className="min-w-0 self-center" />}
        {onToggle && <SidebarToggle rail={rail} onToggle={onToggle} className={rail ? "mx-auto" : ""} />}
      </div>
      {rail && (
        <IconButton label={back} className="self-center" onClick={leave}>
          <ArrowLeftIcon aria-hidden />
        </IconButton>
      )}
      <div className="flex min-h-0 flex-1 flex-col gap-section-gap overflow-y-auto">
        {groups.map((group) => (
          <SidebarSection key={group.title} {...(rail ? {} : { title: group.title })}>
            {group.pages.map((page) => (
              <NavEntry key={page.to} {...page} rail={rail} onNavigate={onNavigate} />
            ))}
          </SidebarSection>
        ))}
      </div>
    </Sidebar>
  );
}
