import { Button } from "@allied/ui/button";
import { Conversation } from "@allied/ui/message";
import { ArrowDownIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import { followTail, type FollowState } from "../../model/follow-tail";
import type { Transcript as Folded } from "../../model/fold";
import { Turn } from "./turn";
import type { TurnActions } from "./turn-actions";

/** How close to the end, in pixels, still counts as reading the newest. */
const NEAR_END = 96;

/**
 * The turns of a conversation in a column that scrolls. It keeps to the newest until the reader scrolls up, then stays
 * where the reader is and offers the way back. `children` follow the last turn.
 */
export function Transcript({
  transcript,
  workspace,
  focus,
  actions,
  children,
}: {
  readonly transcript: Folded;
  readonly workspace: string | null;
  /** A place of the session to show first. */
  readonly focus?: number | undefined;
  readonly actions: TurnActions;
  readonly children?: ReactNode;
}) {
  const { t } = useI18n();
  const scroller = useRef<HTMLDivElement>(null);
  const shown = useRef<number | null>(null);
  const [follow, setFollow] = useState<FollowState>(focus === undefined ? "following" : "reading");
  const { turns, state } = transcript;
  const idle = state === "idle" || state === "ended";
  const target = focus === undefined ? undefined : turns.findLast((turn) => turn.seq <= focus)?.seq;

  useLayoutEffect(() => {
    if (target !== undefined && shown.current !== target) {
      scroller.current?.querySelector(`[data-seq="${String(target)}"]`)?.scrollIntoView({ block: "start" });
      shown.current = target;
    }
  }, [target]);

  useLayoutEffect(() => {
    const column = scroller.current;
    if (column !== null && follow === "following") {
      column.scrollTop = column.scrollHeight;
    }
  });

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scroller}
        data-scroller=""
        className="flex min-h-0 flex-1 flex-col overflow-y-auto px-panel-padding py-region-gap md:px-card-padding"
        onScroll={({ currentTarget: column }) => {
          const atEnd = column.scrollHeight - column.scrollTop - column.clientHeight < NEAR_END;
          setFollow((current) => followTail(current, { type: atEnd ? "bottom" : "left" }));
        }}
      >
        <Conversation>
          {turns.map((turn, index) => {
            const last = index === turns.length - 1;
            return (
              <Turn
                key={turn.seq}
                turn={turn}
                live={last && !idle && turn.end === null}
                last={last}
                idle={idle}
                focused={turn.seq === target}
                workspace={workspace}
                actions={actions}
              />
            );
          })}
          {children}
        </Conversation>
      </div>
      {follow === "reading" && (
        <Button
          variant="secondary"
          size="sm"
          className="absolute bottom-inset self-center"
          onClick={() => {
            setFollow((current) => followTail(current, { type: "jump" }));
          }}
        >
          <ArrowDownIcon aria-hidden />
          {t("transcript.jump")}
        </Button>
      )}
    </div>
  );
}
