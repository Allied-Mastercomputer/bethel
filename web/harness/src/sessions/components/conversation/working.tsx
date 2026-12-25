import { StatusDot } from "@allied/ui/status";
import { useEffect, useState } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import { formatDuration } from "../../../lib/format";

/** The agent is on the turn: since when, counted each second. The count is not read out. */
export function Working({ since }: { readonly since: string | null }) {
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
  const time = now - Date.parse(since ?? "");
  return (
    <p className="flex items-center gap-row-gap text-copy-13 text-text-secondary">
      <StatusDot status="running" />
      <span role="status">{t("transcript.running")}</span>
      {!Number.isNaN(time) && (
        <span aria-hidden className="tabular-nums">
          {formatDuration(Math.max(time, 1000))}
        </span>
      )}
    </p>
  );
}
