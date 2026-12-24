import { Badge } from "@allied/ui/badge";
import { Button } from "@allied/ui/button";
import { RunnerCard } from "@allied/ui/settings-parts";
import { useApiErrorMessage } from "../api/api-error";
import { useI18n } from "../i18n/i18n-context";
import type { RunnerKind, RunnerRow } from "../wire";
import { runnerFacts } from "./model/runner-facts";
import { useTestRunner } from "./queries";

const STATE = { ready: "success", unusable: "danger", on_call: "secondary" } as const;

/** One runner: whether it runs, its models and settings, what can be done to it, and what a test call came to. */
export function RunnerItem({
  runner,
  kind,
  layerName,
  workspace,
  editable,
  removable,
  onEdit,
  onRemove,
}: {
  readonly runner: RunnerRow;
  readonly kind: RunnerKind | undefined;
  /** A layer's name for people. */
  readonly layerName: (id: string) => string;
  readonly workspace: string | undefined;
  /** Whether some layer can be written. */
  readonly editable: boolean;
  /** The layer picked for changes says something about it. */
  readonly removable: boolean;
  readonly onEdit: () => void;
  readonly onRemove: () => void;
}) {
  const { t } = useI18n();
  const message = useApiErrorMessage();
  const test = useTestRunner();
  const result = test.data;
  const notes = [
    runner.health.detail,
    // a key that is missing is what the health tells already
    runner.key?.set === true ? t("models.key.set", { variable: runner.key.variable }) : null,
  ].filter((note) => note !== null);
  const top = runner.layers.at(-1);
  return (
    <RunnerCard
      name={runner.id}
      kind={kind?.title ?? runner.kind ?? t("models.kind.none")}
      layer={top === undefined ? undefined : layerName(top)}
      status={
        <Badge size="sm" variant={STATE[runner.health.state]}>
          {t(`models.state.${runner.health.state}`)}
        </Badge>
      }
      description={notes.length === 0 ? undefined : notes.join(" · ")}
      models={runner.models}
      facts={runnerFacts(runner, kind, layerName, {
        yes: t("models.yes"),
        no: t("models.no"),
        needsTrust: t("models.needsTrust"),
        limit: t("models.limit"),
      })}
      actions={
        <>
          {runner.health.state !== "on_call" && (
            <Button
              variant="ghost"
              size="sm"
              disabled={test.isPending}
              onClick={() => {
                // a failure is shown in the card
                test
                  .run({ runner: runner.id, ...(workspace === undefined ? {} : { workspace }) })
                  .catch(() => undefined);
              }}
            >
              {t("models.test")}
            </Button>
          )}
          <Button variant="ghost" size="sm" disabled={!editable} onClick={onEdit}>
            {t("models.edit")}
          </Button>
          {removable && (
            <Button variant="ghost" size="sm" onClick={onRemove}>
              {t("models.remove")}
            </Button>
          )}
        </>
      }
    >
      {test.isPending && <p className="text-copy-13 text-text-secondary">{t("models.test.running")}</p>}
      {result !== undefined && (
        <p role="status" className={`text-copy-13 ${result.ok ? "text-text-secondary" : "text-status-danger-fg"}`}>
          {result.ok
            ? t("models.test.ok", { model: result.model, seconds: (result.latency_ms / 1000).toFixed(1) })
            : t("models.test.failed", { model: result.model, why: result.error ?? "" })}
        </p>
      )}
      {test.isError && (
        <p role="alert" className="text-copy-13 text-status-danger-fg">
          {message(test.error)}
        </p>
      )}
    </RunnerCard>
  );
}
