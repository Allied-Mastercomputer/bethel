import { Button } from "@allied/ui/button";
import { SettingsRow } from "@allied/ui/web/workspace-shell";
import { useState } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import type { SettingRow } from "../../../wire";
import { stackedRow } from "../../settings-card";
import { fromText, toText } from "../model/value";
import type { SettingsChange } from "../use-settings-change";
import { DraftField } from "./draft-field";
import { SettingAbout, SettingFrom } from "./setting-item";

/** Settings that only make sense together: written side by side and saved in one change. */
export function SettingBlock({
  settings,
  change,
}: {
  readonly settings: readonly SettingRow[];
  readonly change: SettingsChange;
}) {
  const { t } = useI18n();
  const saved = settings.map(({ value }) => toText(value));
  const [texts, setTexts] = useState<readonly string[]>(saved);
  const editable = settings.every((setting) => change.target(setting) !== undefined);
  const values = settings.map(({ shape }, index) => fromText(shape, texts[index] ?? ""));
  const complete = values.filter((value) => value !== null && typeof value !== "string");
  return (
    <form
      className="flex flex-col border-t border-line-subtle first:border-t-0"
      onSubmit={(event) => {
        event.preventDefault();
        change.set(settings, complete);
      }}
    >
      {settings.map((setting, index) => (
        <SettingsRow
          key={setting.key}
          label={setting.title}
          description={<SettingAbout setting={setting} change={change} />}
          className={stackedRow}
        >
          <span className="w-popover-width max-w-full shrink-0">
            <DraftField
              label={setting.title}
              shape={setting.shape}
              text={texts[index] ?? ""}
              placeholder={setting.without ?? undefined}
              disabled={!editable || change.isPending}
              onText={(text) => {
                setTexts(texts.map((other, at) => (at === index ? text : other)));
              }}
            />
          </span>
        </SettingsRow>
      ))}
      <div className="flex items-center justify-end gap-row-gap pb-inset-wide">
        <SettingFrom settings={settings} change={change} />
        <Button
          type="submit"
          size="sm"
          variant="secondary"
          disabled={
            !editable ||
            change.isPending ||
            complete.length < settings.length ||
            texts.every((text, index) => text === saved[index])
          }
        >
          {t("settings.save")}
        </Button>
      </div>
    </form>
  );
}
