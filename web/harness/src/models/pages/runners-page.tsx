import { Button } from "@allied/ui/button";
import { ErrorText } from "@allied/ui/error-text";
import { useState } from "react";
import { QueryView } from "../../api/query-view";
import { useI18n } from "../../i18n/i18n-context";
import { SettingsCard } from "../../settings/settings-card";
import { SettingsPage } from "../../settings/settings-page";
import type { RunnerRow } from "../../wire";
import { LayerSelect } from "../layer-select";
import { useModelCommands, useProfiles, useRunnerKinds, useRunners } from "../queries";
import { RunnerDialog } from "../runner-dialog";
import { RunnerItem } from "../runner-item";
import { useSettingsEdit } from "../use-settings-edit";

/** Every runner with whether it can run, and adding, changing, testing and removing one. */
export function RunnersPage() {
  const { t } = useI18n();
  const edit = useSettingsEdit();
  const runners = useRunners(edit.workspace);
  const kinds = useRunnerKinds();
  const profiles = useProfiles(edit.workspace);
  const { setRunner, removeRunner } = useModelCommands();
  /** The runner in the dialog; `new` for one to add. */
  const [editing, setEditing] = useState<RunnerRow | "new" | null>(null);
  const open = (runner: RunnerRow | "new") => {
    edit.clearFailure();
    setEditing(runner);
  };
  const remove = async (runner: RunnerRow) => {
    if (await edit.agreeToRemove(runner.id)) {
      await edit.send((aim) => removeRunner.run({ ...aim, runner: runner.id }));
    }
  };
  return (
    <SettingsPage title={t("models.runners")} description={t("models.runners.description")}>
      <LayerSelect edit={edit} />
      {edit.failure !== undefined && editing === null && <ErrorText>{edit.failure}</ErrorText>}
      <SettingsCard
        title={t("models.runners")}
        action={
          <Button
            variant="outline"
            size="sm"
            disabled={edit.layer === undefined}
            onClick={() => {
              open("new");
            }}
          >
            {t("models.runner.add")}
          </Button>
        }
      >
        <QueryView query={runners}>
          {(rows) => (
            <div className="flex flex-col gap-row-gap">
              {rows.map((runner) => (
                <RunnerItem
                  key={runner.id}
                  runner={runner}
                  kind={kinds.data?.find((kind) => kind.kind === runner.kind)}
                  layerName={edit.layerName}
                  workspace={edit.workspace}
                  editable={edit.layer !== undefined && kinds.isSuccess}
                  removable={edit.layer !== undefined && runner.layers.includes(edit.layer.id)}
                  onEdit={() => {
                    open(runner);
                  }}
                  onRemove={() => void remove(runner)}
                />
              ))}
            </div>
          )}
        </QueryView>
      </SettingsCard>
      {editing !== null && edit.layer !== undefined && kinds.isSuccess && (
        <RunnerDialog
          runner={editing === "new" ? undefined : editing}
          kinds={kinds.data}
          aliases={profiles.data?.aliases ?? []}
          taken={(runners.data ?? []).map((runner) => runner.id)}
          layer={edit.layer.title}
          file={edit.layer.path ?? edit.layer.title}
          saving={setRunner.isPending}
          error={edit.failure}
          onSave={(runner, change) => {
            void edit.send((aim) => setRunner.run({ ...aim, runner, change })).then((written) => {
              if (written) {
                setEditing(null);
              }
            });
          }}
          onClose={() => {
            setEditing(null);
          }}
        />
      )}
    </SettingsPage>
  );
}
