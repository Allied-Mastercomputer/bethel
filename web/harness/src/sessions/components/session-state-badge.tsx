import type { SessionState } from "../../wire";
import { useI18n } from "../../i18n/i18n-context";
import { Badge } from "@allied/ui/badge";

const variants = {
  idle: "secondary",
  running: "running",
  waiting: "waiting",
  ended: "outline",
} as const satisfies Record<SessionState, string>;

/** Where a session is, as a badge. */
export function SessionStateBadge({ state }: { readonly state: SessionState }) {
  const { t } = useI18n();
  return <Badge variant={variants[state]}>{t(`session.state.${state}`)}</Badge>;
}
