import { CopyIcon, PencilIcon, RotateCcwIcon, Undo2Icon } from "lucide-react";
import { useState } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import { cn } from "@allied/ui/cn";
import { formatCost, formatTokens } from "../../../lib/format";
import { usePref } from "../../../prefs/use-pref";
import { Button } from "@allied/ui/button";
import { IconButton } from "@allied/ui/icon-button";
import { Textarea } from "@allied/ui/textarea";
import type { Turn } from "../../model/fold";
import { groupView, startsFolded, visibleRoots } from "../../model/folding";
import { processRoots, wholeTurnFoldable } from "../../model/process";
import { NoticePart } from "./notice-part";
import type { TranscriptActions } from "./part-props";
import { ProcessGroup } from "./process-group";
import { RunningStatus } from "./running-status";
import { TextPart } from "./text-part";
import { TurnControl } from "./turn-control";

/** The author's prompt, with editing in place for edit and resend. */
function PromptBubble({
  turn,
  actions,
  canChange,
}: {
  readonly turn: Turn;
  readonly actions: TranscriptActions;
  readonly canChange: boolean;
}) {
  const { t } = useI18n();
  const [editing, setEditing] = useState<string | null>(null);
  const prompt = turn.prompt ?? "";
  if (editing !== null) {
    return (
      <div className="ml-auto flex w-full max-w-reader-measure flex-col gap-row-gap">
        <Textarea
          aria-label={t("transcript.edit.field")}
          value={editing}
          onChange={(event) => {
            setEditing(event.target.value);
          }}
        />
        <div className="flex justify-end gap-row-gap">
          <Button
            variant="outline"
            onClick={() => {
              setEditing(null);
            }}
          >
            {t("confirm.cancel")}
          </Button>
          <Button
            disabled={editing.trim() === ""}
            onClick={() => {
              actions.editResend(turn.seq - 1, editing.trim());
              setEditing(null);
            }}
          >
            {t("transcript.edit.send")}
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="group/prompt ml-auto flex max-w-reader-measure flex-col items-end gap-inline-gap sm:flex-row-reverse sm:items-start">
      <p className="rounded-card bg-agent-user-message px-padding-x py-padding-y text-body whitespace-pre-wrap">
        {prompt}
      </p>
      <div className="flex shrink-0 gap-inline-gap opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within/prompt:opacity-100 sm:group-hover/prompt:opacity-100">
        <IconButton
          label={t("transcript.copy")}
          onClick={() => {
            actions.copy(prompt);
          }}
        >
          <CopyIcon aria-hidden />
        </IconButton>
        {canChange && (
          <>
            <IconButton
              label={t("transcript.edit")}
              onClick={() => {
                setEditing(prompt);
              }}
            >
              <PencilIcon aria-hidden />
            </IconButton>
            <IconButton
              label={t("transcript.revert")}
              onClick={() => {
                actions.revert(turn.seq - 1);
              }}
            >
              <Undo2Icon aria-hidden />
            </IconButton>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * One turn: the prompt, the turn control, the process groups, replies and notices (folded as a whole by the
 * work-details preferences), the running indicator, a failure row, and the footer with what it cost.
 */
export function TurnView({
  turn,
  live,
  last,
  idle,
  focused,
  followed,
  actions,
}: {
  readonly turn: Turn;
  /** The turn in flight: its last part may still grow. */
  readonly live: boolean;
  readonly last: boolean;
  /** The session runs no turn, so the transcript may change. */
  readonly idle: boolean;
  /** Reached by a deep link: marked until the reader moves on. */
  readonly focused: boolean;
  /** A human message was sent after this turn. */
  readonly followed: boolean;
  readonly actions: TranscriptActions;
}) {
  const { t, language } = useI18n();
  const [mode] = usePref("workDetails");
  const [timing] = usePref("collapseTiming");
  const [replies] = usePref("foldedReplies");
  const [manual, setManual] = useState<boolean | null>(null);
  const roots = processRoots(turn);
  const foldable = wholeTurnFoldable(turn, roots);
  const folded = foldable && (manual ?? startsFolded(mode, timing, { foldable, followed }));
  const visible = visibleRoots(roots, folded, replies);
  const lastPart = turn.parts.at(-1)?.seq;
  const answer = turn.parts
    .filter((part) => part.kind === "text")
    .map((part) => part.text)
    .join("\n\n");
  return (
    <article
      className={cn(
        "group/turn flex scroll-mt-20 flex-col gap-stack-gap rounded-card",
        focused && "ring-2 ring-line-focus ring-offset-4 ring-offset-background",
      )}
      data-seq={turn.seq}
    >
      {turn.prompt !== null && <PromptBubble turn={turn} actions={actions} canChange={idle} />}
      {turn.end !== null && (
        <TurnControl
          turn={turn}
          foldable={foldable}
          folded={folded}
          onToggle={() => {
            setManual(!folded);
          }}
        />
      )}
      {visible.map((root) => {
        switch (root.kind) {
          case "group":
            return (
              <ProcessGroup
                key={root.key}
                group={root}
                view={groupView(mode, !root.closed)}
                live={live && root.parts.at(-1)?.seq === lastPart}
                actions={actions}
              />
            );
          case "reply":
            return (
              <TextPart
                key={root.key}
                part={root.part}
                live={live && root.part.seq === lastPart}
                actions={actions}
              />
            );
          case "notice":
            return <NoticePart key={root.key} part={root.part} live={false} actions={actions} />;
        }
      })}
      {live && <RunningStatus startedAt={turn.startedAt} />}
      {turn.end?.outcome === "failed" && (
        <p role="alert" className="flex items-center gap-row-gap text-caption text-status-danger-fg">
          <span aria-hidden className="size-indicator shrink-0 rounded-pill bg-status-danger-fg" />
          {t("transcript.failed", { reason: turn.end.reason })}
        </p>
      )}
      {turn.end !== null && (
        <footer
          className={cn(
            "flex flex-wrap items-center gap-row-gap text-caption text-text-tertiary",
            !last &&
              "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/turn:opacity-100 [@media(hover:hover)]:group-hover/turn:opacity-100",
          )}
        >
          {turn.usage !== null && (
            <span>
              {t("transcript.usage", {
                input: formatTokens(turn.usage.tokens.input, language),
                output: formatTokens(turn.usage.tokens.output, language),
              })}
              {turn.usage.costMicros !== null &&
                t("list.separator") + formatCost(turn.usage.costMicros, language)}
            </span>
          )}
          {answer !== "" && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                actions.copy(answer);
              }}
            >
              <CopyIcon aria-hidden />
              {t("transcript.copy")}
            </Button>
          )}
          {last && idle && turn.end.outcome !== "done" && (
            <Button variant="ghost" size="sm" onClick={actions.retry}>
              <RotateCcwIcon aria-hidden />
              {t("transcript.retry")}
            </Button>
          )}
        </footer>
      )}
    </article>
  );
}
