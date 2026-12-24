import { Field } from "@allied/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@allied/ui/select";
import { useI18n } from "../i18n/i18n-context";
import type { Effort, ModelTarget, RunnerRow } from "../wire";

/** The value of a select whose choice is "leave it to the default"; no runner or model has an empty name. */
const DEFAULT = "~";
const EFFORTS: readonly Effort[] = ["low", "medium", "high"];

/** The runner, model and effort of one target of a route. */
export function TargetFields({
  target,
  alias,
  runners,
  onChange,
}: {
  readonly target: ModelTarget;
  readonly alias: string;
  readonly runners: readonly RunnerRow[];
  readonly onChange: (target: ModelTarget) => void;
}) {
  const { t } = useI18n();
  const runner = runners.find((row) => row.id === target.runner);
  const own = runner?.models.find((m) => m.alias === alias)?.model;
  const effortOf = (value: string) => EFFORTS.find((effort) => effort === value);
  return (
    <div className="grid grid-cols-1 gap-row-gap sm:grid-cols-3">
      <Select
        value={target.runner}
        onValueChange={(id) => {
          // the model belongs to the runner it was picked on
          onChange({ runner: id, ...(target.effort === undefined ? {} : { effort: target.effort }) });
        }}
      >
        <Field label={t("models.runner")} className="min-w-0">
          <SelectTrigger className="w-full min-w-0 [&>span]:truncate">
            <SelectValue />
          </SelectTrigger>
        </Field>
        <SelectContent>
          {runners.map((row) => (
            <SelectItem key={row.id} value={row.id}>
              {row.id}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={target.model ?? DEFAULT}
        onValueChange={(value) => {
          const { model: _, ...rest } = target;
          onChange(value === DEFAULT ? rest : { ...rest, model: value });
        }}
      >
        <Field label={t("models.model")} className="min-w-0">
          <SelectTrigger className="w-full min-w-0 [&>span]:truncate">
            <SelectValue />
          </SelectTrigger>
        </Field>
        <SelectContent>
          <SelectItem value={DEFAULT}>
            {own === undefined ? t("models.model.none") : t("models.model.default", { model: own })}
          </SelectItem>
          {(runner?.offers ?? []).map((model) => (
            <SelectItem key={model} value={model}>
              {model}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={target.effort ?? DEFAULT}
        onValueChange={(value) => {
          const { effort: _, ...rest } = target;
          const effort = effortOf(value);
          onChange(effort === undefined ? rest : { ...rest, effort });
        }}
      >
        <Field label={t("models.effort")} className="min-w-0">
          <SelectTrigger className="w-full min-w-0 [&>span]:truncate">
            <SelectValue />
          </SelectTrigger>
        </Field>
        <SelectContent>
          <SelectItem value={DEFAULT}>{t("models.effort.default")}</SelectItem>
          {EFFORTS.map((effort) => (
            <SelectItem key={effort} value={effort}>
              {t(`models.effort.${effort}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
