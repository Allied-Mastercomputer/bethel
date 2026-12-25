import { useI18n } from "../i18n/i18n-context";
import { AppearanceCard } from "./components/appearance-card";
import { ShortcutsCard } from "./components/shortcuts-card";
import type { SettingsSection } from "./section";

/** The settings of the app itself. */
export const appSection: SettingsSection = {
  useHeading: () => {
    const { t } = useI18n();
    return { title: t("settings.app"), description: t("settings.app.description") };
  },
  parts: [
    { path: "appearance", Card: AppearanceCard },
    { path: "shortcuts", Card: ShortcutsCard },
  ],
};
