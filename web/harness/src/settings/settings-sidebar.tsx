import { IconButton } from "@allied/ui/icon-button";
import { Sidebar, SidebarSection } from "@allied/ui/sidebar";
import { BackLink } from "@allied/ui/workspace-shell";
import { ArrowLeftIcon, KeyboardIcon, MessageSquareTextIcon, PaletteIcon } from "lucide-react";
import { useNavigate } from "react-router";
import type { FrameSidebarProps } from "../frame/frame-sidebar";
import { NavEntry } from "../frame/nav-entry";
import { useReturnPath } from "../frame/return-path";
import { SidebarToggle } from "../frame/sidebar-toggle";
import {
  useHarness,
  type SettingsGroup,
  type WorkspaceSwitchInfo,
} from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";

const noGroups = (): readonly SettingsGroup[] => [];
const noSwitch = (): WorkspaceSwitchInfo | null => null;

/** The settings' own sidebar: the way back to the workspace, the app's pages, then the groups the harness gives. */
export function SettingsSidebar({ mode, onNavigate, onToggle }: FrameSidebarProps) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { useSettingsGroups = noGroups, useWorkspaceSwitch = noSwitch } = useHarness();
  const workspace = useWorkspaceSwitch();
  const returnPath = useReturnPath();
  const rail = mode === "rail";
  const app: SettingsGroup = {
    title: t("settings.app"),
    pages: [
      { to: "/settings/appearance", label: t("settings.appearance"), icon: PaletteIcon },
      { to: "/settings/conversation", label: t("settings.conversation"), icon: MessageSquareTextIcon },
      { to: "/settings/shortcuts", label: t("settings.shortcuts"), icon: KeyboardIcon },
    ],
  };
  const groups = [app, ...useSettingsGroups()];
  const back = workspace === null ? t("settings.back") : t("settings.backTo", { name: workspace.title });
  const leave = () => {
    onNavigate?.();
    void navigate(returnPath);
  };
  return (
    <Sidebar aria-label={t("settings.title")} className="w-full">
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
