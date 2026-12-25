import { Button } from "@allied/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@allied/ui/web/dialog";
import { ErrorText } from "@allied/ui/error-text";
import { Field } from "@allied/ui/field";
import { Input } from "@allied/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@allied/ui/select";
import { Textarea } from "@allied/ui/textarea";
import { useState, type ComponentProps } from "react";
import { useI18n } from "../i18n/i18n-context";
import type { ModelAlias, RunnerChange, RunnerKind, RunnerRow, RunnerSettingInfo } from "../wire";
import { changeOf, draftOf, isComplete, isRunnerName } from "./runner-draft";

/** The value of a select whose choice is "not set". */
const UNSET = "~";

/** The field of one setting, by what the setting takes; one that is changed in the file only is shown and locked. */
function SettingField({
  info,
  value,
  file,
  onChange,
}: {
  readonly info: RunnerSettingInfo;
  readonly value: string;
  readonly file: string;
  readonly onChange: (value: string) => void;
}) {
  const { t } = useI18n();
  const about = info.writable ? info.about : `${info.about} ${t("models.fileOnly", { file })}`;
  const { shape } = info;
  if (shape.kind === "flag" || shape.kind === "one_of") {
    const words = shape.kind === "flag" ? ["true", "false"] : shape.words;
    return (
      <Select
        value={value === "" ? UNSET : value}
        disabled={!info.writable}
        onValueChange={(next) => {
          onChange(next === UNSET ? "" : next);
        }}
      >
        <Field label={info.key} description={about}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
        </Field>
        <SelectContent>
          <SelectItem value={UNSET}>{t("models.unset")}</SelectItem>
          {words.map((word) => (
            <SelectItem key={word} value={word}>
              {word === "true" ? t("models.yes") : word === "false" ? t("models.no") : word}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }
  const shared = {
    value,
    disabled: !info.writable,
    onChange: (event: { readonly target: { readonly value: string } }) => {
      onChange(event.target.value);
    },
  };
  return (
    <Field label={info.key} description={about}>
      {shape.kind === "list" ? <Textarea {...shared} /> : <Input {...shared} />}
    </Field>
  );
}

/** Adds a runner, or changes one: its kind, its settings and the model of each alias. */
export function RunnerDialog({
  runner,
  kinds,
  aliases,
  taken,
  layer,
  file,
  saving,
  error,
  onSave,
  onClose,
}: {
  /** The runner to change; none to add one. */
  readonly runner: RunnerRow | undefined;
  readonly kinds: readonly RunnerKind[];
  readonly aliases: readonly ModelAlias[];
  /** The names in use. */
  readonly taken: readonly string[];
  /** The name of the layer a save writes, and its file. */
  readonly layer: string;
  readonly file: string;
  readonly saving: boolean;
  readonly error: string | undefined;
  readonly onSave: (id: string, change: RunnerChange) => void;
  readonly onClose: () => void;
}) {
  const { t } = useI18n();
  const [before] = useState(() => draftOf(kinds[0]?.kind ?? "", runner));
  const [draft, setDraft] = useState(before);
  const kind = kinds.find((k) => k.kind === draft.kind);
  const adding = runner === undefined;
  const nameError = !adding || draft.id === ""
    ? undefined
    : taken.includes(draft.id)
      ? t("models.name.taken")
      : isRunnerName(draft.id)
        ? undefined
        : t("models.name.invalid");
  const change = changeOf(kind, before, draft);
  const limitOk = draft.maxConcurrent.trim() === "" || /^[1-9]\d*$/.test(draft.maxConcurrent.trim());
  const ready =
    draft.id !== "" && nameError === undefined && limitOk && isComplete(kind, draft) && Object.keys(change).length > 0;
  const submit: ComponentProps<"form">["onSubmit"] = (event) => {
    event.preventDefault();
    if (ready) {
      onSave(draft.id, change);
    }
  };
  const served = aliases.filter((alias) => kind?.uses.includes(alias.uses) ?? true);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent closeLabel={t("overlay.close")} className="max-h-dvh overflow-y-auto">
        <form onSubmit={submit} className="flex flex-col gap-section-gap">
          <DialogHeader>
            <DialogTitle>{adding ? t("models.runner.add") : runner.id}</DialogTitle>
            <DialogDescription>{kind?.about ?? t("models.runner.describe")}</DialogDescription>
          </DialogHeader>
          {adding && (
            <>
              <Field label={t("models.name")} error={nameError}>
                <Input
                  value={draft.id}
                  onChange={(event) => {
                    setDraft({ ...draft, id: event.target.value });
                  }}
                />
              </Field>
              <Select
                value={draft.kind}
                onValueChange={(next) => {
                  setDraft({ ...draft, kind: next, settings: {} });
                }}
              >
                <Field label={t("models.kind")}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                </Field>
                <SelectContent>
                  {kinds.map((k) => (
                    <SelectItem key={k.kind} value={k.kind} description={k.about}>
                      {k.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}
          {(kind?.settings ?? []).map((info) => (
            <SettingField
              key={info.key}
              info={info}
              file={file}
              value={draft.settings[info.key] ?? ""}
              onChange={(value) => {
                setDraft({ ...draft, settings: { ...draft.settings, [info.key]: value } });
              }}
            />
          ))}
          {served.map((alias) => (
            <Field key={alias.alias} label={t("models.modelFor", { alias: alias.title })} description={alias.about}>
              <Input
                value={draft.models[alias.alias] ?? ""}
                onChange={(event) => {
                  setDraft({ ...draft, models: { ...draft.models, [alias.alias]: event.target.value } });
                }}
              />
            </Field>
          ))}
          <Field
            label={t("models.limit")}
            description={t("models.limit.description")}
            {...(limitOk ? {} : { error: t("models.limit.invalid") })}
          >
            <Input
              inputMode="numeric"
              value={draft.maxConcurrent}
              onChange={(event) => {
                setDraft({ ...draft, maxConcurrent: event.target.value });
              }}
            />
          </Field>
          {error !== undefined && <ErrorText>{error}</ErrorText>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("confirm.cancel")}
            </Button>
            <Button type="submit" disabled={saving || !ready}>
              {t("models.saveTo", { layer })}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}