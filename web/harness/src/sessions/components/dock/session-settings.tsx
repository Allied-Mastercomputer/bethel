import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@allied/ui/select";
import type { SessionChoices, SessionSettings as Settings } from "../../../wire";
import { useI18n } from "../../../i18n/i18n-context";

/** The value that leaves a setting to the host. */
const HOST = "*";

/** The models by the backend that serves them, in the order the host lists them. */
function byBackend(models: SessionChoices["models"]) {
  const groups = new Map<string, SessionChoices["models"][number][]>();
  for (const model of models) {
    groups.set(model.backend, [...(groups.get(model.backend) ?? []), model]);
  }
  return [...groups];
}

/** What the agent's next turns run with: the model, how hard it thinks and what it may do. */
export function SessionSettings({
  settings,
  choices,
  onChange,
}: {
  readonly settings: Settings;
  readonly choices: SessionChoices;
  readonly onChange: (settings: Settings) => void;
}) {
  const { t } = useI18n();
  return (
    <>
      <Select
        value={settings.model ?? HOST}
        onValueChange={(model) => {
          onChange({ ...settings, model: model === HOST ? null : model });
        }}
      >
        <SelectTrigger size="sm" variant="ghost" aria-label={t("chips.model")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={HOST}>{t("chips.model.default")}</SelectItem>
          {byBackend(choices.models).map(([backend, models]) => (
            <SelectGroup key={backend}>
              <SelectLabel>{backend}</SelectLabel>
              {models.map(({ name }) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
      {choices.efforts.length > 0 && (
        <Select
          value={settings.effort ?? HOST}
          onValueChange={(picked) => {
            onChange({ ...settings, effort: choices.efforts.find((effort) => effort === picked) ?? null });
          }}
        >
          <SelectTrigger size="sm" variant="ghost" aria-label={t("chips.effort")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={HOST}>{t("chips.effort.default")}</SelectItem>
            {choices.efforts.map((effort) => (
              <SelectItem key={effort} value={effort}>
                {t(`chips.effort.${effort}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <Select
        value={settings.mode ?? HOST}
        onValueChange={(picked) => {
          onChange({ ...settings, mode: choices.modes.find((mode) => mode === picked) ?? null });
        }}
      >
        <SelectTrigger size="sm" variant="ghost" aria-label={t("chips.mode")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={HOST}>{t("chips.mode.default")}</SelectItem>
          {choices.modes.map((mode) => (
            <SelectItem key={mode} value={mode}>
              {t(`chips.mode.${mode}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
