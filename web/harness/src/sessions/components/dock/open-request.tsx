import { Button } from "@allied/ui/button";
import type { ReactNode } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import type { Pending } from "../../model/pending";
import { ApprovalRequest } from "./approval-request";
import { QuestionRequest } from "./question-request";

/** How the reader answers the agent's requests. */
export interface RequestActions {
  readonly approve: (call: number, allow: boolean, scope: "once" | "always") => void;
  readonly answer: (question: number, text: string) => void;
  readonly putOff: (key: string) => void;
  readonly open: (key: string) => void;
}

/** The first request that waits stands in the composer's place (`children`), unless the reader put it off. */
export function OpenRequest({
  session,
  pending,
  putOff,
  actions,
  children,
}: {
  readonly session: string;
  readonly pending: readonly Pending[];
  readonly putOff: ReadonlySet<string>;
  readonly actions: RequestActions;
  readonly children: ReactNode;
}) {
  const { t } = useI18n();
  const [oldest] = pending;
  const request = pending.find(({ key }) => !putOff.has(key));
  if (request === undefined) {
    return (
      <>
        {oldest !== undefined && (
          <Button variant="ghost" size="sm" className="self-start" onClick={() => { actions.open(oldest.key); }}>
            {t("transcript.pending.closed", { count: pending.length })}
          </Button>
        )}
        {children}
      </>
    );
  }
  const close = () => {
    actions.putOff(request.key);
  };
  return (
    <>
      {request.kind === "approval" ? (
        <ApprovalRequest
          key={request.key}
          request={request}
          onDecide={(allow, scope) => {
            actions.approve(request.call, allow, scope);
          }}
          onClose={close}
        />
      ) : (
        <QuestionRequest
          key={request.key}
          session={session}
          request={request}
          onAnswer={(text) => {
            actions.answer(request.id, text);
          }}
          onClose={close}
        />
      )}
      {pending.length > 1 && (
        <p className="text-label-12 text-text-tertiary">
          {t("transcript.pending.more", { count: pending.length - 1 })}
        </p>
      )}
    </>
  );
}
