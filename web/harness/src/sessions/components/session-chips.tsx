import type { SessionChoices, SessionSettings } from "../../wire";
import { useI18n } from "../../i18n/i18n-context";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@allied/ui/select";

/** The value of a choice that leaves the setting to the host. */
const HOST_DEFAULT = "*";

const chip = "h-control-sm gap-inline-gap rounded-pill px-padding-x text-label";

/** The mode of the session's next turns as a compact choice (the model and effort live in the model seat). */
export function SessionChips({
  settings,
  choices,
  onChange,
}: {
  readonly settings: SessionSettings;
  readonly choices: SessionChoices;
  readonly onChange: (settings: SessionSettings) => void;
}) {
  const { t } = useI18n();
  const value = (current: string | null) => current ?? HOST_DEFAULT;
  return (
    <div className="flex min-w-0 [scrollbar-width:none] items-center gap-row-gap overflow-x-auto">
      <Select
        value={value(settings.mode)}
        onValueChange={(picked) => {
          onChange({ ...settings, mode: choices.modes.find((mode) => mode === picked) ?? null });
        }}
      >
        <SelectTrigger className={chip} aria-label={t("chips.mode")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={HOST_DEFAULT}>{t("chips.mode.default")}</SelectItem>
          {choices.modes.map((mode) => (
            <SelectItem key={mode} value={mode}>
              {t(`chips.mode.${mode}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
