import { Button } from "@allied/ui/button";
import { ChangeSummary } from "@allied/ui/web/change-summary";
import { Message } from "@allied/ui/message";
import { Reasoning } from "@allied/ui/reasoning";
import { ShowMore } from "@allied/ui/show-more";
import { useState } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import { questionKey } from "../../model/pending";
import { groupTitle, type Root } from "../../model/process";
import { changedFile, workOf } from "../../model/turn-view";
import { ToolItem } from "./tool-item";
import type { TurnActions } from "./turn-actions";
import { useTitleWords } from "./use-title-words";

/** How many calls a group shows before the rest are folded. */
const SHOWN = 5;

/** What the agent did between two answers: its thinking under one line, the tools it used and the files it changed. */
export function TurnWork({
  group,
  workspace,
  actions,
}: {
  readonly group: Extract<Root, { kind: "group" }>;
  readonly workspace: string | null;
  readonly actions: TurnActions;
}) {
  const { t } = useI18n();
  const words = useTitleWords();
  const [all, setAll] = useState(false);
  const { thinking, calls, questions, diffs } = workOf(group.parts);
  const hidden = calls.length - SHOWN;
  return (
    <>
      {thinking !== "" && (
        <Reasoning label={groupTitle(group, words)} streaming={!group.closed}>
          {thinking}
        </Reasoning>
      )}
      {calls.length > 0 && (
        <div className="flex flex-col gap-inline-gap">
          {(all || hidden <= 0 ? calls : calls.slice(-SHOWN)).map((call) => (
            <ToolItem key={call.seq} call={call} workspace={workspace} />
          ))}
          {hidden > 0 && (
            <ShowMore
              expanded={all}
              onExpandedChange={setAll}
              moreLabel={t("transcript.tools.more", { count: hidden })}
              lessLabel={t("transcript.tools.less")}
            />
          )}
        </div>
      )}
      {questions.map((question) => (
        <div key={question.seq} className="flex flex-col gap-row-gap">
          <p className="text-copy-14 text-text-primary">{question.text}</p>
          {question.answer === null ? (
            <Button
              variant="secondary"
              size="sm"
              className="self-start"
              onClick={() => {
                actions.openRequest(questionKey(question.id));
              }}
            >
              {t("transcript.question.send")}
            </Button>
          ) : (
            <Message sender="user" aria-label={t("transcript.question.answeredLabel")}>
              {question.answer === "" ? t("transcript.question.skipped") : question.answer}
            </Message>
          )}
        </div>
      ))}
      {diffs.length > 0 && (
        <ChangeSummary
          title={t("transcript.changes", { count: diffs.length })}
          files={diffs.map(changedFile)}
          onOpen={(path) => {
            const diff = diffs.find((change) => change.path === path);
            if (diff) {
              actions.openDiff(diff.seq);
            }
          }}
        />
      )}
    </>
  );
}