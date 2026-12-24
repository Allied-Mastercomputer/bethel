import { Segmented } from "@allied/ui/segmented";
import { SettingsRow } from "@allied/ui/workspace-shell";
import { useI18n } from "../../i18n/i18n-context";
import { prefSchema } from "../../prefs/prefs-schema";
import { usePref } from "../../prefs/use-pref";
import { SettingsCard } from "../settings-card";
import { SettingsPage } from "../settings-page";

/** How long text reads and how much of the agent's work a conversation shows, kept on this device. */
export function ConversationPage() {
  const { t } = useI18n();
  const [prose, setProse] = usePref("proseSize");
  const [details, setDetails] = usePref("workDetails");
  const [timing, setTiming] = usePref("collapseTiming");
  const [replies, setReplies] = usePref("foldedReplies");
  return (
    <SettingsPage title={t("settings.conversation")} description={t("settings.conversation.description")}>
      <SettingsCard title={t("settings.prose")}>
        <SettingsRow label={t("settings.prose.size")} description={t("settings.prose.description")}>
          <Segmented
            label={t("settings.prose.size")}
            value={prose}
            options={prefSchema.proseSize.choices.map((size) => ({ value: size, label: t(`settings.prose.${size}`) }))}
            onValueChange={setProse}
          />
        </SettingsRow>
      </SettingsCard>
      <SettingsCard title={t("settings.work")}>
        <SettingsRow label={t("settings.workDetails")} description={t("settings.workDetails.description")}>
          <Segmented
            label={t("settings.workDetails")}
            value={details}
            options={prefSchema.workDetails.choices.map((detail) => ({
              value: detail,
              label: t(`settings.workDetails.${detail}`),
            }))}
            onValueChange={setDetails}
          />
        </SettingsRow>
        <SettingsRow label={t("settings.collapseTiming")}>
          <Segmented
            label={t("settings.collapseTiming")}
            value={timing}
            options={prefSchema.collapseTiming.choices.map((when) => ({
              value: when,
              label: t(`settings.collapseTiming.${when}`),
            }))}
            onValueChange={setTiming}
          />
        </SettingsRow>
        <SettingsRow label={t("settings.foldedReplies")}>
          <Segmented
            label={t("settings.foldedReplies")}
            value={replies}
            options={prefSchema.foldedReplies.choices.map((which) => ({
              value: which,
              label: t(`settings.foldedReplies.${which}`),
            }))}
            onValueChange={setReplies}
          />
        </SettingsRow>
      </SettingsCard>
    </SettingsPage>
  );
}
