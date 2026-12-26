import { StatusIcon, type RunStatus } from "@allied/ui/status";
import { useI18n } from "../../i18n/i18n-context";
import { formatCost, formatDuration } from "../../lib/format";
import type { RunStepView, StepState } from "../model/run";

const icons: Partial<Record<StepState, RunStatus>> = {
  running: "running",
  waiting: "waiting",
  done: "success",
  failed: "error",
};

const row =
  "grid grid-cols-[var(--spacing-icon-lg)_minmax(0,1fr)_auto_auto] items-center gap-x-row-gap py-inset md:grid-cols-[var(--spacing-icon-lg)_var(--spacing-column-label)_minmax(0,1fr)_var(--spacing-column-narrow)_var(--spacing-column-narrow)]";
const note = "truncate text-copy-13 text-text-secondary max-md:col-span-3 max-md:col-start-2 max-md:row-start-2";
const figure = "text-right font-mono text-label-12-mono text-text-secondary";

/** The steps of a run in order: how each went, what it came to, how long it took and its cost. */
export function RunSteps({
  steps,
  waits,
}: {
  readonly steps: readonly RunStepView[];
  /** What the run waits for, as the step after the last one done. */
  readonly waits?: { readonly title: string; readonly about: string } | undefined;
}) {
  const { language } = useI18n();
  const begun = steps.filter(({ step }) => step.status !== "pending");
  const ahead = steps.filter(({ step }) => step.status === "pending");
  const line = ({ step }: RunStepView) => {
    const icon = icons[step.status];
    const took =
      step.started !== null && step.ended !== null
        ? formatDuration(Date.parse(step.ended) - Date.parse(step.started))
        : "";
    return (
      <li key={step.id} className={row}>
        <span className="flex">
          {icon === undefined ? (
            <span aria-hidden className="w-icon-sm text-center text-text-tertiary">
              ·
            </span>
          ) : (
            <StatusIcon status={icon} />
          )}
        </span>
        <span className={`truncate text-label-14 ${icon === undefined ? "text-text-tertiary" : "text-text-primary"}`}>
          {step.title}
        </span>
        <span className={step.note === null ? "max-md:hidden" : note}>{step.note}</span>
        <span className={figure}>{took}</span>
        <span className={figure}>
          {step.cost_micros !== null && formatCost(step.cost_micros, language)}
        </span>
      </li>
    );
  };
  return (
    <ul className="flex flex-col">
      {begun.map(line)}
      {waits !== undefined && (
        <li className={row}>
          <span className="flex">
            <StatusIcon status="waiting" />
          </span>
          <span className="truncate text-label-14 text-text-primary">{waits.title}</span>
          <span className={note}>{waits.about}</span>
        </li>
      )}
      {ahead.map(line)}
    </ul>
  );
}
