import { Button } from "@allied/ui/button";
import { useState } from "react";
import { QueryView } from "../../api/query-view";
import { useI18n } from "../../i18n/i18n-context";
import { SettingsCard } from "../../settings/settings-card";
import type { RunnerRow } from "../../wire";
import { useModelCommands, useProfiles, useRunnerKinds, useRunners } from "../queries";
import { RunnerDialog } from "../runner-dialog";
import { useSettingsEdit } from "../use-settings-edit";
import { RunnerItem } from "./runner-item";

/** Every runner, and adding or changing one. */
export function RunnersCard() {
  const { t } = useI18n();
  const edit = useSettingsEdit();
  const runners = useRunners(edit.workspace);
  const kinds = useRunnerKinds();
  const profiles = useProfiles(edit.workspace);
  const { setRunner } = useModelCommands();
  /** The runner in the dialog; `new` for one to add. */
  const [editing, setEditing] = useState<RunnerRow | "new" | null>(null);
  const { layer } = edit;
  const open = (runner: RunnerRow | "new") => {
    edit.clearFailure();
    setEditing(runner);
  };
  return (
    <SettingsCard title={t("models.runners")} description={t("models.runners.description")}>
      <QueryView query={runners}>
        {(rows) => (
          <div className="flex flex-col gap-row-gap">
            {rows.map((runner) => (
              <RunnerItem
                key={runner.id}
                runner={runner}
                kind={kinds.data?.find((kind) => kind.kind === runner.kind)}
                layerName={edit.layerName}
                onEdit={
                  layer !== undefined && kinds.isSuccess && runner.layers.includes(layer.id)
                    ? () => {
                        open(runner);
                      }
                    : undefined
                }
              />
            ))}
            <div className="flex flex-wrap items-center gap-row-gap">
              <Button
                variant="secondary"
                size="sm"
                disabled={layer === undefined || !kinds.isSuccess}
                onClick={() => {
                  open("new");
                }}
              >
                {t("models.runner.add")}
              </Button>
              {kinds.data && (
                <span className="text-copy-13 text-text-secondary">
                  {t("models.runner.kinds", { kinds: kinds.data.map(({ title }) => title).join(", ") })}
                </span>
              )}
            </div>
          </div>
        )}
      </QueryView>
      {editing !== null && layer !== undefined && kinds.isSuccess && (
        <RunnerDialog
          runner={editing === "new" ? undefined : editing}
          kinds={kinds.data}
          aliases={profiles.data?.aliases ?? []}
          taken={(runners.data ?? []).map((runner) => runner.id)}
          layer={layer.title}
          file={layer.path ?? layer.title}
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
    </SettingsCard>
  );
}
