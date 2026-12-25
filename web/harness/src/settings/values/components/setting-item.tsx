import { Badge } from "@allied/ui/badge";
import { ErrorText } from "@allied/ui/error-text";
import { Switch } from "@allied/ui/switch";
import { SettingsLayerBadge } from "@allied/ui/web/settings-parts";
import { SettingsRow } from "@allied/ui/web/workspace-shell";
import type { ReactNode } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import type { SettingRow } from "../../../wire";
import { toText } from "../model/value";
import type { SettingsChange } from "../use-settings-change";
import { SettingControl } from "./setting-control";

/** A row whose control goes under its name on a narrow page. */
export const stacked = "max-md:flex-col max-md:items-stretch max-md:gap-row-gap";

/** A line of the host with its `code` drawn as such. */
function Prose({ text }: { readonly text: string }) {
  return text.split("`").map((part, index) => (index % 2 === 1 ? <code key={index} className="font-mono">{part}</code> : part));
}

/** What to know about a setting: what it does, when a change counts, and what is wrong with what its file holds. */
export function SettingAbout({ setting, change }: { readonly setting: SettingRow; readonly change: SettingsChange }) {
  const { t } = useI18n();
  const skipped = setting.sources.find((source) => source.skipped);
  return (
    <>
      <Prose text={[setting.about, ...(setting.note === null ? [] : [setting.note])].join(" ")} />
      {setting.counts === "restart" && <> {t("settings.restart")}</>}
      {skipped !== undefined && (
        <span className="block">
          <Badge size="sm" variant="warning">
            {t("settings.skipped", { layer: change.layerName(skipped.layer) })}
          </Badge>
        </span>
      )}
      {setting.problem !== null && <ErrorText>{setting.problem}</ErrorText>}
    </>
  );
}

/** The layer a setting comes from, with a way back to the one below. */
export function SettingFrom({ settings, change }: { readonly settings: readonly SettingRow[]; readonly change: SettingsChange }) {
  const { t } = useI18n();
  const held = settings.find(({ layer }) => layer !== null);
  if (held?.layer == null) {
    return <SettingsLayerBadge>{t("settings.default")}</SettingsLayerBadge>;
  }
  const canReset = change.target(held)?.id === held.layer;
  return (
    <SettingsLayerBadge
      disabled={change.isPending}
      resetLabel={t("settings.reset")}
      onReset={
        canReset
          ? () => {
              change.reset(settings);
            }
          : undefined
      }
    >
      {change.layerName(held.layer)}
    </SettingsLayerBadge>
  );
}

/** One setting: its name and what it does, its control, and the layer its value comes from. */
export function SettingItem({ setting, change }: { readonly setting: SettingRow; readonly change: SettingsChange }) {
  const { t } = useI18n();
  const { title, shape, value } = setting;
  const editable = change.target(setting) !== undefined;
  const disabled = !editable || change.isPending;
  const about = <SettingAbout setting={setting} change={change} />;
  const from = <SettingFrom settings={[setting]} change={change} />;
  const row = (control: ReactNode) => (
    <SettingsRow label={title} description={about} className={stacked}>
      <span className="flex shrink-0 flex-wrap items-center gap-row-gap">
        {control}
        {from}
      </span>
    </SettingsRow>
  );
  if (shape.kind === "some_of") {
    const items = value?.kind === "list" ? value.items : [];
    return (
      <div role="group" aria-label={title} className="flex flex-col">
        {row(null)}
        {shape.choices.map((choice) => (
          <SettingsRow key={choice.value} label={choice.label}>
            <Switch
              aria-label={choice.label}
              disabled={disabled}
              checked={items.includes(choice.value)}
              onCheckedChange={(on) => {
                const kept = items.filter((item) => item !== choice.value);
                change.set([setting], [{ kind: "list", items: on ? [...kept, choice.value] : kept }]);
              }}
            />
          </SettingsRow>
        ))}
      </div>
    );
  }
  if (!editable) {
    return row(
      <span className="font-mono text-label-13-mono break-all text-text-primary">
        {toText(value) || (setting.without ?? t("settings.unset"))}
      </span>,
    );
  }
  const control = (
    <SettingControl
      // what the file says now replaces what was being written
      key={toText(value)}
      setting={setting}
      disabled={disabled}
      onSet={(next) => {
        change.set([setting], [next]);
      }}
      onReset={() => {
        change.reset([setting]);
      }}
    />
  );
  if (shape.kind === "list") {
    return (
      <div className="flex flex-col gap-row-gap border-t border-line-subtle pb-inset-wide first:border-t-0">
        {row(null)}
        {control}
      </div>
    );
  }
  return row(shape.kind === "flag" || shape.kind === "one_of" ? control : <span className="w-column-label">{control}</span>);
}
