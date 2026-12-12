import { ArrowDownIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import { Button } from "@allied/ui/button";
import { followTail, type FollowState } from "../../model/follow-tail";
import type { Transcript as Folded } from "../../model/fold";
import type { TranscriptActions } from "./part-props";
import { TranscriptContext } from "./transcript-context";
import { TurnView } from "./turn-view";

/** How close to the bottom, in pixels, still counts as reading the latest. */
const FOLLOW_SLACK = 96;

/**
 * A session's turns in order. It follows the tail until the reader scrolls up; then it stays where the reader is,
 * also across a resync (the parts keep their keys), and offers "Jump to latest".
 */
export function Transcript({
  transcript,
  actions,
  focus,
  book = null,
}: {
  readonly transcript: Folded;
  /** The book the session works on, for the tool previews. */
  readonly book?: string | null;
  readonly actions: TranscriptActions;
  /** A session place to show first (a deep link): its turn is scrolled to and marked. */
  readonly focus?: number;
}) {
  const end = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const { t } = useI18n();
  const [follow, setFollow] = useState<FollowState>(focus === undefined ? "following" : "reading");
  const shown = useRef<number | null>(null);
  const { turns, state } = transcript;
  const idle = state === "idle" || state === "ended";

  useLayoutEffect(() => {
    const onScroll = () => {
      const scroller = document.scrollingElement ?? document.documentElement;
      const atBottom =
        scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < FOLLOW_SLACK;
      setFollow((current) => followTail(current, { type: atBottom ? "bottom" : "left" }));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const target = focus === undefined ? undefined : turns.findLast((turn) => turn.seq <= focus)?.seq;
  useLayoutEffect(() => {
    if (target === undefined || shown.current === target) {
      return;
    }
    list.current
      ?.querySelector(`[data-seq="${String(target)}"]`)
      ?.scrollIntoView({ block: "start" });
    shown.current = target;
  }, [target]);

  useLayoutEffect(() => {
    if (follow === "following") {
      end.current?.scrollIntoView({ block: "end" });
    }
  });

  return (
    <TranscriptContext value={{ book }}>
      <div ref={list} className="flex flex-col gap-region-gap">
        {turns.map((turn, index) => (
          <TurnView
            key={turn.seq}
            turn={turn}
            live={!idle && index === turns.length - 1 && turn.end === null}
            last={index === turns.length - 1}
            idle={idle}
            focused={turn.seq === target}
            followed={index < turns.length - 1}
            actions={actions}
          />
        ))}
        <div ref={end} />
        {follow === "reading" && (
          <Button
            variant="outline"
            size="sm"
            className="sticky bottom-card-padding self-center rounded-pill"
            onClick={() => {
              setFollow((current) => followTail(current, { type: "jump" }));
              end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
            }}
          >
            <ArrowDownIcon aria-hidden />
            {t("transcript.jump")}
          </Button>
        )}
      </div>
    </TranscriptContext>
  );
}
