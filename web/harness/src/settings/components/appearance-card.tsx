import { Segmented } from "@allied/ui/segmented";
import { SettingsRow } from "@allied/ui/web/workspace-shell";
import { useAppearance } from "../../appearance/appearance-context";
import { ThemePicker } from "../../appearance/theme-picker";
import { useI18n } from "../../i18n/i18n-context";
import { SettingsCard } from "../settings-card";

/** How the app looks on this device: its theme and its density. */
export function AppearanceCard() {
  const { t } = useI18n();
  const { appearance, schema, update } = useAppearance();
  return (
    <SettingsCard title={t("settings.appearance")} description={t("settings.appearance.description")}>
      <div className="flex flex-col gap-section-gap">
        <ThemePicker label={t("appearance.theme")} themes={schema.choices.theme} value={appearance} onChange={update} />
        <SettingsRow label={t("appearance.density")} description={t("settings.density.description")}>
          <Segmented
            label={t("appearance.density")}
            value={appearance.density}
            options={schema.choices.density.map((density) => ({
              value: density,
              label: t(`appearance.density.${density}`),
            }))}
            onValueChange={(density) => {
              update({ density });
            }}
          />
        </SettingsRow>
      </div>
    </SettingsCard>
  );
}