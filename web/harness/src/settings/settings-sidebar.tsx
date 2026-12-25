import { KeyboardIcon, PaletteIcon } from "lucide-react";
import type { FrameSidebarProps } from "../frame/frame-sidebar";
import { PlaceSidebar } from "../frame/place-sidebar";
import { useHarness, type SettingsGroup } from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";

const noGroups = (): readonly SettingsGroup[] => [];

/** The settings' sidebar: the app's own pages, then the groups the harness gives. */
export function SettingsSidebar(props: FrameSidebarProps) {
  const { t } = useI18n();
  const { useSettingsGroups = noGroups } = useHarness();
  const app: SettingsGroup = {
    title: t("settings.app"),
    pages: [
      { to: "/settings/appearance", label: t("settings.appearance"), icon: PaletteIcon },
      { to: "/settings/shortcuts", label: t("settings.shortcuts"), icon: KeyboardIcon },
    ],
  };
  return <PlaceSidebar {...props} label={t("settings.title")} groups={[app, ...useSettingsGroups()]} />;
}
