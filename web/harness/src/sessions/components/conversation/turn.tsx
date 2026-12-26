import { Button } from "@allied/ui/button";
import { cn } from "@allied/ui/cn";
import { ErrorCard } from "@allied/ui/error-card";
import { IconButton } from "@allied/ui/icon-button";
import { Markdown } from "@allied/ui/markdown";
import { Message } from "@allied/ui/message";
import { Note } from "@allied/ui/note";
import { CopyIcon, RotateCcwIcon } from "lucide-react";
import { useHarness } from "../../../harness/harness-context";
import type { Level } from "../../../wire";
import { useI18n } from "../../../i18n/i18n-context";
import { formatCost, formatDuration } from "../../../lib/format";
import type { Turn as FoldedTurn } from "../../model/fold";
import { processRoots } from "../../model/process";
import { answerOf, turnTime } from "../../model/turn-view";
import { Prompt } from "./prompt";
import type { TurnActions } from "./turn-actions";
import { TurnWork } from "./turn-work";
import { Working } from "./working";

const noteOf = { info: "default", warn: "warning", fail: "danger" } as const satisfies Record<Level, string>;

/** How a turn ended, how long it took and what it cost, in one line. */
function useSummary(turn: FoldedTurn): string {
  const { t, language } = useI18n();
  const time = turnTime(turn);
  const cost = turn.usage?.costMicros ?? null;
  return [
    turn.end?.outcome === "cancelled" ? t("transcript.turn.stopped") : null,
    time === null ? null : formatDuration(time),
    cost === null ? null : formatCost(cost, language),
  ]
    .filter((part) => part !== null)
    .join(t("list.separator"));
}

/** One turn: the person's words, then the agent's work and answers in the order they came. */
export function Turn({
  turn,
  live,
  last,
  idle,
  focused,
  workspace,
  actions,
}: {
  readonly turn: FoldedTurn;
  /** The agent is on this turn now. */
  readonly live: boolean;
  readonly last: boolean;
  /** No turn runs, so the conversation may change. */
  readonly idle: boolean;
  /** An address points at this turn. */
  readonly focused: boolean;
  readonly workspace: string | null;
  readonly actions: TurnActions;
}) {
  const { t } = useI18n();
  const summary = useSummary(turn);
  const answer = answerOf(turn);
  const Foot = useHarness().answer?.Foot;
  const newest = turn.parts.at(-1)?.seq;
  const retry = (
    <Button variant="secondary" size="sm" onClick={actions.retry}>
      <RotateCcwIcon aria-hidden />
      {t("transcript.retry")}
    </Button>
  );
  return (
    <article
      data-seq={turn.seq}
      aria-current={focused || undefined}
      className={cn(
        "flex scroll-mt-region-gap flex-col gap-region-gap",
        focused && "rounded-card outline-2 outline-offset-4 outline-line-focus",
      )}
    >
      {turn.prompt !== null && (
        <Prompt text={turn.prompt} before={turn.seq - 1} editable={idle} actions={actions} />
      )}
      <Message
        sender="assistant"
        actions={
          turn.end !== null && (
            <>
              {answer !== "" && (
                <IconButton
                  size="icon-sm"
                  label={t("transcript.copy")}
                  onClick={() => {
                    actions.copy(answer);
                  }}
                >
                  <CopyIcon aria-hidden />
                </IconButton>
              )}
              {last && idle && turn.end.outcome === "cancelled" && retry}
              <span className="px-inset-tight text-label-12 tabular-nums">{summary}</span>
            </>
          )
        }
      >
        {processRoots(turn).map((root) => {
          switch (root.kind) {
            case "group":
              return <TurnWork key={root.key} group={root} workspace={workspace} actions={actions} />;
            case "reply":
              return <Markdown key={root.key} text={root.part.text} streaming={live && root.part.seq === newest} />;
            case "notice":
              return (
                <Note key={root.key} size="sm" variant={noteOf[root.part.level]}>
                  {root.part.text}
                </Note>
              );
          }
        })}
        {Foot !== undefined && turn.end !== null && answer !== "" && <Foot text={answer} workspace={workspace} />}
        {live && <Working since={turn.startedAt} />}
        {turn.end?.outcome === "failed" && (
          <ErrorCard title={t("transcript.turn.failed")} action={last && idle ? retry : undefined}>
            {turn.end.reason}
          </ErrorCard>
        )}
      </Message>
    </article>
  );
}
