import type { MuxStatus } from "../wire";
import { useConnectionStatus } from "../api/api-context";
import { useI18n } from "../i18n/i18n-context";
import { Badge } from "@allied/ui/badge";

const variants = {
  connecting: "waiting",
  open: "success",
  reconnecting: "warning",
  closed: "danger",
} as const satisfies Record<MuxStatus, string>;

/** The state of the connection to the host. */
export function ConnectionBadge() {
  const { t } = useI18n();
  const status = useConnectionStatus();
  return (
    <Badge variant={variants[status]} role="status">
      {t(`connection.${status}`)}
    </Badge>
  );
}
