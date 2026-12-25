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
import { useState, type ComponentProps } from "react";
import { useI18n } from "../i18n/i18n-context";
import type { ModelAlias, ModelRoute, ModelTarget, RunnerRow } from "../wire";
import { TargetFields } from "./target-fields";

/** Edits where one alias goes: the runner tried first, then the ones tried after it. */
export function RouteDialog({
  alias,
  route,
  runners,
  layer,
  saving,
  error,
  onSave,
  onClose,
}: {
  readonly alias: ModelAlias;
  /** The route now; none for an alias the profile does not route. */
  readonly route: ModelRoute | undefined;
  readonly runners: readonly RunnerRow[];
  /** The name of the layer a save writes. */
  readonly layer: string;
  readonly saving: boolean;
  readonly error: string | undefined;
  readonly onSave: (route: ModelRoute) => void;
  readonly onClose: () => void;
}) {
  const { t } = useI18n();
  const usable = runners.filter((row) => row.uses.includes(alias.uses));
  const first = usable[0]?.id ?? "";
  const [targets, setTargets] = useState<readonly ModelTarget[]>(
    route === undefined ? [{ runner: first }] : [route.first, ...route.fallback],
  );
  const submit: ComponentProps<"form">["onSubmit"] = (event) => {
    event.preventDefault();
    const [head, ...fallback] = targets;
    if (head !== undefined) {
      onSave({ first: head, fallback });
    }
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent closeLabel={t("overlay.close")}>
        <form onSubmit={submit} className="flex flex-col gap-section-gap">
          <DialogHeader>
            <DialogTitle>{alias.title}</DialogTitle>
            <DialogDescription>{alias.about}</DialogDescription>
          </DialogHeader>
          {targets.map((target, index) => (
            // a target has no name of its own: its place in the order is what it is
            // eslint-disable-next-line react-x/no-array-index-key
            <section key={index} className="flex flex-col gap-inset" aria-label={place(index)}>
              <div className="flex items-center justify-between">
                <h3 className="text-label-13 text-text-secondary">{place(index)}</h3>
                {index > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setTargets(targets.filter((_, other) => other !== index));
                    }}
                  >
                    {t("models.fallback.remove")}
                  </Button>
                )}
              </div>
              <TargetFields
                target={target}
                alias={alias.alias}
                runners={usable}
                onChange={(next) => {
                  setTargets(targets.map((other, at) => (at === index ? next : other)));
                }}
              />
            </section>
          ))}
          <Button
            type="button"
            variant="outline"
            className="self-start"
            disabled={usable.length === 0}
            onClick={() => {
              setTargets([...targets, { runner: first }]);
            }}
          >
            {t("models.fallback.add")}
          </Button>
          {error !== undefined && <ErrorText>{error}</ErrorText>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("confirm.cancel")}
            </Button>
            <Button type="submit" disabled={saving || targets.some((target) => target.runner === "")}>
              {t("models.saveTo", { layer })}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );

  function place(index: number): string {
    return index === 0 ? t("models.first") : t("models.fallback", { n: index });
  }
}