import { LoaderCircleIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import { formatDuration } from "../../../lib/format";

/**
 * The tail indicator of a running turn: the elapsed time in whole seconds from the turn's start, ticking once a
 * second. Only the start is announced (politely); the ticks are not.
 */
export function RunningStatus({ startedAt }: { readonly startedAt: string | null }) {
  const { t } = useI18n();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, []);
  const started = startedAt === null ? null : Date.parse(startedAt);
  const elapsed = started === null || Number.isNaN(started) ? null : Math.max(now - started, 1000);
  return (
    <div className="flex items-center gap-row-gap text-caption text-muted-foreground">
      <span role="status" className="sr-only">
        {t("transcript.running.started")}
      </span>
      <LoaderCircleIcon aria-hidden className="size-icon animate-spin motion-reduce:animate-none" />
      <span aria-hidden>{t("transcript.running")}</span>
      {elapsed !== null && (
        <span aria-hidden className="tabular-nums">
          {formatDuration(elapsed)}
        </span>
      )}
    </div>
  );
}
