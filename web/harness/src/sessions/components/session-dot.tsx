import { StatusDot, type RunStatus } from "@allied/ui/status";
import type { SessionRow } from "../../wire";
import { useI18n } from "../../i18n/i18n-context";
import { rowStatus, type RowStatus } from "../model/session-rows";

const dots = { waiting: "waiting", running: "running", unread: "success" } as const satisfies Record<RowStatus, RunStatus>;

/** What a session signals, as a dot; nothing when it signals nothing. */
export function SessionDot({ row }: { readonly row: SessionRow }) {
  const { t } = useI18n();
  const status = rowStatus(row);
  return status === null ? null : (
    <StatusDot role="img" status={dots[status]} aria-label={t(`sessions.status.${status}`)} />
  );
}
