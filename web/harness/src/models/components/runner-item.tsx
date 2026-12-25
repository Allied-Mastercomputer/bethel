import { Badge } from "@allied/ui/badge";
import { IconButton } from "@allied/ui/icon-button";
import { RunnerCard } from "@allied/ui/web/settings-parts";
import { PencilIcon } from "lucide-react";
import { useI18n } from "../../i18n/i18n-context";
import type { RunnerKind, RunnerRow } from "../../wire";
import { runnerFacts } from "../model/runner-facts";

/** One runner: its kind, its models, its settings and its key, each with the layer that set it. */
export function RunnerItem({
  runner,
  kind,
  layerName,
  onEdit,
}: {
  readonly runner: RunnerRow;
  readonly kind: RunnerKind | undefined;
  /** A layer's name for people. */
  readonly layerName: (id: string) => string;
  /** Changes it; none for a runner no file that can be written says anything about. */
  readonly onEdit: (() => void) | undefined;
}) {
  const { t } = useI18n();
  const top = runner.layers.at(-1);
  return (
    <RunnerCard
      name={runner.id}
      kind={kind?.title ?? runner.kind ?? t("models.kind.none")}
      layer={top === undefined ? undefined : layerName(top)}
      description={kind?.about}
      models={runner.models.map(({ alias, model, layer }) => ({ alias, model, layer: layerName(layer) }))}
      facts={runnerFacts(runner, kind, layerName, {
        yes: t("models.yes"),
        no: t("models.no"),
        needsTrust: t("models.needsTrust"),
        limit: t("models.limit"),
      })}
      actions={
        onEdit && (
          <IconButton size="sm" label={t("models.edit", { name: runner.id })} onClick={onEdit}>
            <PencilIcon aria-hidden />
          </IconButton>
        )
      }
    >
      {runner.key !== null && (
        <p className="flex flex-wrap items-center gap-row-gap text-copy-13 text-text-primary">
          {t("models.key")}
          <span className="font-mono text-label-12-mono">{runner.key.variable}</span>
          <Badge size="sm" variant={runner.key.set ? "success" : "warning"}>
            {t(runner.key.set ? "models.key.set" : "models.key.unset")}
          </Badge>
          <span className="text-text-secondary">{t("models.key.about")}</span>
        </p>
      )}
    </RunnerCard>
  );
}