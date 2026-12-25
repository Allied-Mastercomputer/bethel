import { Segmented } from "@allied/ui/segmented";
import { SettingsRow } from "@allied/ui/workspace-shell";
import { useAppearance } from "../../appearance/appearance-context";
import { ThemePicker } from "../../appearance/theme-picker";
import { useI18n } from "../../i18n/i18n-context";
import { languages } from "../../i18n/messages";
import { prefSchema } from "../../prefs/prefs-schema";
import { usePref } from "../../prefs/use-pref";
import { SettingsCard } from "../settings-card";
import { SettingsPage } from "../settings-page";

/** How the app looks on this device: its theme, light or dark, its density, its text and its language. */
export function AppearancePage() {
  const { t, language, setLanguage } = useI18n();
  const { appearance, schema, update } = useAppearance();
  const [prose, setProse] = usePref("proseSize");
  return (
    <SettingsPage title={t("settings.appearance")} description={t("settings.appearance.description")}>
      <SettingsCard title={t("appearance.theme")} description={t("settings.theme.description")}>
        <ThemePicker
          label={t("appearance.theme")}
          themes={schema.choices.theme}
          value={appearance.theme}
          onChange={(theme) => {
            update({ theme });
          }}
        />
      </SettingsCard>
      <SettingsCard title={t("settings.display")}>
        <SettingsRow label={t("appearance.mode")} description={t("settings.mode.description")}>
          <Segmented
            label={t("appearance.mode")}
            value={appearance.mode}
            options={schema.choices.mode.map((mode) => ({ value: mode, label: t(`appearance.mode.${mode}`) }))}
            onValueChange={(mode) => {
              update({ mode });
            }}
          />
        </SettingsRow>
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
        <SettingsRow label={t("settings.prose.size")} description={t("settings.prose.description")}>
          <Segmented
            label={t("settings.prose.size")}
            value={prose}
            options={prefSchema.proseSize.choices.map((size) => ({ value: size, label: t(`settings.prose.${size}`) }))}
            onValueChange={setProse}
          />
        </SettingsRow>
        <SettingsRow label={t("appearance.language")}>
          <Segmented
            label={t("appearance.language")}
            value={language}
            options={languages.map((choice) => ({ value: choice, label: t(`language.${choice}`) }))}
            onValueChange={setLanguage}
          />
        </SettingsRow>
      </SettingsCard>
    </SettingsPage>
  );
}
