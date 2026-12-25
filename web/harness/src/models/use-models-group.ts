import { CpuIcon, LayersIcon, RouteIcon } from "lucide-react";
import type { SettingsGroup, SettingsPageItem } from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";

/** The model settings in the settings' sidebar, then `more`, for an app that mounts `modelsSection`. */
export function useModelsGroup(more: readonly SettingsPageItem[] = []): SettingsGroup {
  const { t } = useI18n();
  return {
    title: t("models.title"),
    pages: [
      { to: "/settings/models/layers", label: t("models.layers"), icon: LayersIcon },
      { to: "/settings/models/runners", label: t("models.runners"), icon: CpuIcon },
      { to: "/settings/models/profiles", label: t("models.profiles"), icon: RouteIcon },
      ...more,
    ],
  };
}
