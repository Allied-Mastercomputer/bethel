import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@allied/ui/select";
import { Switch } from "@allied/ui/switch";
import { useState } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import type { SettingRow, SettingValue } from "../../../wire";
import { fromText, toText } from "../model/value";
import { DraftField } from "./draft-field";

/** The control of one setting, by what it takes; a picked value counts at once, a written one when the field is left. */
export function SettingControl({
  setting,
  disabled,
  onSet,
  onReset,
}: {
  readonly setting: SettingRow;
  readonly disabled: boolean;
  readonly onSet: (value: SettingValue) => void;
  readonly onReset: () => void;
}) {
  const { t } = useI18n();
  const { title, shape, value, without } = setting;
  const [text, setText] = useState(toText(value));
  if (shape.kind === "flag") {
    return (
      <Switch
        aria-label={title}
        disabled={disabled}
        checked={value?.kind === "flag" && value.on}
        onCheckedChange={(on) => {
          onSet({ kind: "flag", on });
        }}
      />
    );
  }
  if (shape.kind === "one_of") {
    return (
      <Select
        value={toText(value)}
        disabled={disabled}
        onValueChange={(picked) => {
          onSet({ kind: "text", text: picked });
        }}
      >
        <SelectTrigger size="sm" aria-label={title} className="w-column-label">
          <SelectValue placeholder={without ?? t("settings.unset")} />
        </SelectTrigger>
        <SelectContent>
          {shape.choices.map((choice) => (
            <SelectItem key={choice.value} value={choice.value}>
              {choice.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }
  return (
    <DraftField
      label={title}
      shape={shape}
      text={text}
      placeholder={without ?? undefined}
      disabled={disabled}
      onText={setText}
      onDone={() => {
        const read = fromText(shape, text);
        if (typeof read === "string" || text === toText(value)) {
          return;
        }
        if (read === null) {
          onReset();
        } else {
          onSet(read);
        }
      }}
    />
  );
}
