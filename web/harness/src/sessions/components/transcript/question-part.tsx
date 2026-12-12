import { MessageCircleQuestionIcon } from "lucide-react";
import { useI18n } from "../../../i18n/i18n-context";
import { Badge } from "@allied/ui/badge";
import { Button } from "@allied/ui/button";
import { questionKey } from "../../model/pending";
import type { PartProps } from "./part-props";

/**
 * A question in the transcript: the question in one row; once answered, the answer as a user-style bubble; while it
 * waits, "Open" brings its card to the composer seat.
 */
export function QuestionPart({ part, actions }: PartProps<"question">) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-inline-gap py-item-padding-y">
      <div className="flex min-w-0 flex-wrap items-center gap-row-gap text-label">
        <MessageCircleQuestionIcon aria-hidden className="size-icon shrink-0 text-status-info-fg" />
        <span className="min-w-0">{part.text}</span>
        {part.answer === null && (
          <>
            <Badge variant="waiting">{t("transcript.pending.waiting")}</Badge>
            <Button
              variant="link"
              size="sm"
              onClick={() => {
                actions.openPending?.(questionKey(part.id));
              }}
            >
              {t("transcript.pending.open")}
            </Button>
          </>
        )}
      </div>
      {part.answer !== null && (
        <p className="ml-auto max-w-reader-measure rounded-card bg-agent-user-message px-padding-x py-padding-y text-body whitespace-pre-wrap">
          <span className="sr-only">{t("transcript.question.answeredLabel")}</span>
          {part.answer === "" ? t("transcript.question.skipped") : part.answer}
        </p>
      )}
    </div>
  );
}
