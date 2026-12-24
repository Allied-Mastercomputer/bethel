import { ChevronRightIcon } from "lucide-react";
import { useI18n } from "../../../i18n/i18n-context";
import { cn } from "@allied/ui/cn";
import { formatDuration } from "../../../lib/format";
import type { Turn } from "../../model/fold";

/**
 * How an ended turn ended: "Completed in 1m 20s" (tabular numerals), "Failed" or "Stopped". On a turn that
 * may fold it is the toggle of the turn's work.
 */
export function TurnControl({
  turn,
  foldable,
  folded,
  onToggle,
}: {
  readonly turn: Turn;
  readonly foldable: boolean;
  readonly folded: boolean;
  readonly onToggle: () => void;
}) {
  const { t } = useI18n();
  const started = turn.startedAt === null ? Number.NaN : Date.parse(turn.startedAt);
  const ended = turn.endedAt === null ? Number.NaN : Date.parse(turn.endedAt);
  const known = !Number.isNaN(started) && !Number.isNaN(ended);
  const label =
    turn.end?.outcome === "failed"
      ? t("transcript.turn.failed")
      : turn.end?.outcome === "cancelled"
        ? t("transcript.turn.stopped")
        : known
          ? t("transcript.turn.completed", { duration: formatDuration(ended - started) })
          : t("transcript.turn.completedNoTime");
  const text = <span className="text-caption tabular-nums">{label}</span>;
  if (!foldable) {
    return <div className="my-inline-gap flex items-center gap-inline-gap text-text-tertiary">{text}</div>;
  }
  return (
    <button
      type="button"
      aria-expanded={!folded}
      aria-label={`${label}. ${t("transcript.turn.toggle")}`}
      onClick={onToggle}
      className="group/control my-inline-gap flex w-fit items-center gap-inline-gap rounded-control text-text-tertiary outline-none focus-visible:ring-[3px] focus-visible:ring-line-focus/50 [@media(hover:hover)]:hover:text-text-primary"
    >
      {text}
      <ChevronRightIcon
        aria-hidden
        className={cn(
          "size-icon transition-transform motion-reduce:transition-none",
          !folded && "rotate-90",
        )}
      />
    </button>
  );
}
