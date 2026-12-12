import type { ReactNode } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import { Button } from "@allied/ui/button";
import type { Pending } from "../../model/pending";
import { ApprovalCard } from "./approval-card";
import { QuestionCard } from "./question-card";

/**
 * The composer seat: the first open request the author has not closed takes the composer's place (an approval or a
 * question card); otherwise the composer (`children`) shows. One request at a time; the others wait.
 */
export function ComposerSeat({
  session,
  pending,
  closed,
  onApprove,
  onAnswer,
  onClose,
  onOpen,
  children,
}: {
  readonly session: string;
  readonly pending: readonly Pending[];
  /** Keys of the requests the author closed without answering. */
  readonly closed: ReadonlySet<string>;
  readonly onApprove: (call: number, allow: boolean, scope: "once" | "always") => void;
  readonly onAnswer: (question: number, text: string) => void;
  readonly onClose: (key: string) => void;
  /** Brings a closed request back. */
  readonly onOpen: (key: string) => void;
  readonly children: ReactNode;
}) {
  const { t } = useI18n();
  const first = pending.find((request) => !closed.has(request.key));
  const reopen = pending[0];
  if (first === undefined) {
    return (
      <div className="flex flex-col gap-row-gap">
        {reopen !== undefined && (
          <p className="flex flex-wrap items-center gap-row-gap text-caption text-muted-foreground">
            {t("transcript.pending.closed", { count: pending.length })}
            <Button
              variant="link"
              size="sm"
              className="h-auto px-0"
              onClick={() => {
                onOpen(reopen.key);
              }}
            >
              {t("transcript.pending.open")}
            </Button>
          </p>
        )}
        {children}
      </div>
    );
  }
  const waiting = pending.length - 1;
  return (
    <div className="flex flex-col gap-row-gap">
      {first.kind === "approval" ? (
        <ApprovalCard
          key={first.key}
          request={first}
          onDecide={(allow, scope) => {
            onApprove(first.call, allow, scope);
          }}
          onClose={() => {
            onClose(first.key);
          }}
        />
      ) : (
        <QuestionCard
          key={first.key}
          session={session}
          request={first}
          onAnswer={(text) => {
            onAnswer(first.id, text);
          }}
          onClose={() => {
            onClose(first.key);
          }}
        />
      )}
      {waiting > 0 && (
        <p className="text-caption text-muted-foreground">
          {t("transcript.pending.more", { count: waiting })}
        </p>
      )}
    </div>
  );
}
