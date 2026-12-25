import { Badge } from "@allied/ui/badge";
import { useConnectionStatus } from "../api/api-context";
import { useI18n } from "../i18n/i18n-context";
import type { MuxStatus } from "../wire";

const variants = {
  connecting: "waiting",
  reconnecting: "warning",
  closed: "danger",
} as const satisfies Record<Exclude<MuxStatus, "open">, string>;

/** The connection to the host, said only while it is not there. */
export function ConnectionBadge() {
  const { t } = useI18n();
  const status = useConnectionStatus();
  return (
    <span role="status" className="contents">
      {status !== "open" && (
        <Badge size="sm" variant={variants[status]}>
          {t(`connection.${status}`)}
        </Badge>
      )}
    </span>
  );
}
