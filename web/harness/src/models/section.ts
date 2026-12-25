import { useI18n } from "../i18n/i18n-context";
import type { SettingsSection } from "../settings/section";
import { LayersCard } from "./components/layers-card";
import { ProfilesCard } from "./components/profiles-card";
import { RunnersCard } from "./components/runners-card";

/** Where model work runs: the files that say it, the runners and the profiles. */
export const section: SettingsSection = {
  useHeading: () => {
    const { t } = useI18n();
    return { title: t("models.title"), description: t("models.description") };
  },
  parts: [
    { path: "models/layers", Card: LayersCard },
    { path: "models/runners", Card: RunnersCard },
    { path: "models/profiles", Card: ProfilesCard },
  ],
};
