import { Badge } from "@allied/ui/badge";
import { Button } from "@allied/ui/button";
import { Entity, EntityList } from "@allied/ui/entity";
import { SectionHeader } from "@allied/ui/section-header";
import { useApiErrorMessage } from "../api/api-error";
import { useI18n } from "../i18n/i18n-context";
import type { RunnerRow } from "../wire";
import { useTestRunner } from "./queries";

const STATE = { ready: "success", unusable: "danger", on_call: "secondary" } as const;

/** One runner: its kind, whether it runs, where its key comes from, and what a test call came to. */
function Runner({
  runner,
  layerName,
  workspace,
  removable,
  onEdit,
  onRemove,
}: {
  readonly runner: RunnerRow;
  readonly layerName: (id: string) => string;
  readonly workspace: string | undefined;
  /** The layer picked for changes says something about it. */
  readonly removable: boolean;
  readonly onEdit: () => void;
  readonly onRemove: () => void;
}) {
  const { t } = useI18n();
  const message = useApiErrorMessage();
  const test = useTestRunner();
  const facts = [
    runner.kind ?? t("models.kind.none"),
    runner.health.detail,
    // a key that is missing is what the health tells already
    runner.key?.set === true ? t("models.key.set", { variable: runner.key.variable }) : null,
    t("models.from", { layers: runner.layers.map(layerName).join(", ") }),
  ].filter((fact) => fact !== null);
  const result = test.data;
  return (
    <div className="flex flex-col">
      <Entity
        title={runner.id}
        trailing={
          <>
            <Badge variant={STATE[runner.health.state]}>{t(`models.state.${runner.health.state}`)}</Badge>
            {runner.health.state !== "on_call" && (
              <Button
                variant="ghost"
                size="sm"
                disabled={test.isPending}
                onClick={() => {
                  // a failure is shown under the row
                  test
                    .run({ runner: runner.id, ...(workspace === undefined ? {} : { workspace }) })
                    .catch(() => undefined);
                }}
              >
                {t("models.test")}
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={onEdit}>
              {t("models.edit")}
            </Button>
            {removable && (
              <Button variant="ghost" size="sm" onClick={onRemove}>
                {t("models.remove")}
              </Button>
            )}
          </>
        }
      />
      <p className="pb-inset text-copy-13 text-text-secondary">{facts.join(" · ")}</p>
      {test.isPending && <p className="pb-inset text-copy-13 text-text-secondary">{t("models.test.running")}</p>}
      {result !== undefined && (
        <p role="status" className={`pb-inset text-copy-13 ${result.ok ? "text-text-secondary" : "text-status-danger-fg"}`}>
          {result.ok
            ? t("models.test.ok", { model: result.model, seconds: (result.latency_ms / 1000).toFixed(1) })
            : t("models.test.failed", { model: result.model, why: result.error ?? "" })}
        </p>
      )}
      {test.isError && (
        <p role="alert" className="pb-inset text-copy-13 text-status-danger-fg">
          {message(test.error)}
        </p>
      )}
    </div>
  );
}

/** The runners, with what can be done to each. */
export function RunnerSection({
  runners,
  layer,
  layerName,
  workspace,
  onAdd,
  onEdit,
  onRemove,
}: {
  readonly runners: readonly RunnerRow[];
  /** The layer changes go to; none when nothing can be written. */
  readonly layer: string | undefined;
  /** A layer's name for people. */
  readonly layerName: (id: string) => string;
  readonly workspace: string | undefined;
  readonly onAdd: () => void;
  readonly onEdit: (runner: RunnerRow) => void;
  readonly onRemove: (runner: RunnerRow) => void;
}) {
  const { t } = useI18n();
  return (
    <section aria-labelledby="models-runners" className="flex flex-col gap-inset">
      <SectionHeader id="models-runners" title={t("models.runners")}>
        <Button variant="outline" size="sm" disabled={layer === undefined} onClick={onAdd}>
          {t("models.runner.add")}
        </Button>
      </SectionHeader>
      <EntityList>
        {runners.map((runner) => (
          <Runner
            key={runner.id}
            runner={runner}
            layerName={layerName}
            workspace={workspace}
            removable={layer !== undefined && runner.layers.includes(layer)}
            onEdit={() => {
              onEdit(runner);
            }}
            onRemove={() => {
              onRemove(runner);
            }}
          />
        ))}
      </EntityList>
    </section>
  );
}
