import { StatusDot, type RunStatus } from "@allied/ui/status";
import type { ReactNode } from "react";
import { useI18n } from "../../i18n/i18n-context";
import type { StepState } from "../model/run";

const dots: Partial<Record<StepState, RunStatus>> = {
  running: "running",
  waiting: "waiting",
  done: "success",
  failed: "error",
};

/** One part of what a run works on: its name and where it is, then its steps while they matter. */
export function RunBlockCard({
  title,
  detail,
  state,
  children,
}: {
  readonly title: ReactNode;
  /** The part's own name beside its place, such as a chapter's title. */
  readonly detail?: ReactNode;
  readonly state: StepState;
  readonly children?: ReactNode;
}) {
  const { t } = useI18n();
  const dot = dots[state];
  return (
    <section
      className={`flex flex-col rounded-card border px-panel-padding py-inset-wide ${state === "waiting" ? "border-status-waiting-fg" : "border-line-subtle"}`}
    >
      <header className="flex items-center gap-row-gap">
        <h2 className="shrink-0 text-label-13 text-text-secondary">{title}</h2>
        {detail !== undefined && <span className="min-w-0 truncate text-label-14 text-text-primary">{detail}</span>}
        <span className="ml-auto flex shrink-0 items-center gap-row-gap text-label-12 text-text-secondary">
          {dot !== undefined && <StatusDot status={dot} />}
          {t(`runs.state.${state}`)}
        </span>
      </header>
      {children !== undefined && <div className="mt-inset border-t border-line-subtle">{children}</div>}
    </section>
  );
}
