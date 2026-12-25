import { Button } from "@allied/ui/button";
import { RequestCard } from "@allied/ui/request-card";
import { useEffect, useState } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import type { Pending } from "../../model/pending";

type Scope = "once" | "always";

/** A key pressed in a field or on a control is meant for it, not for the card. */
const isElsewhere = ({ target }: KeyboardEvent) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(target.tagName));

/** The agent asks to use a tool: Enter allows it once, Escape denies it; only the first answer counts. */
export function ApprovalRequest({
  request,
  onDecide,
  onClose,
}: {
  readonly request: Extract<Pending, { kind: "approval" }>;
  readonly onDecide: (allow: boolean, scope: Scope) => void;
  readonly onClose: () => void;
}) {
  const { t } = useI18n();
  const [sent, setSent] = useState(false);
  const decide = (allow: boolean, scope: Scope) => {
    setSent(true);
    onDecide(allow, scope);
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const allow = event.key === "Enter";
      if (sent || event.isComposing || isElsewhere(event) || !(allow || event.key === "Escape")) {
        return;
      }
      event.preventDefault();
      setSent(true);
      onDecide(allow, "once");
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [sent, onDecide]);
  return (
    <RequestCard
      title={t("transcript.approval.title", { name: request.name })}
      closeLabel={t("transcript.pending.close")}
      onClose={onClose}
      actions={
        <>
          <Button size="sm" disabled={sent} onClick={() => { decide(true, "once"); }}>
            {t("transcript.approval.once")}
          </Button>
          <Button size="sm" variant="secondary" disabled={sent} onClick={() => { decide(true, "always"); }}>
            {t("transcript.approval.always")}
          </Button>
          <Button size="sm" variant="ghost" disabled={sent} onClick={() => { decide(false, "once"); }}>
            {t("transcript.approval.deny")}
          </Button>
          <span className="ml-auto text-label-12 text-text-tertiary">{t("transcript.approval.keys")}</span>
        </>
      }
    >
      <p className="font-mono text-copy-13-mono break-words text-text-primary">{request.detail}</p>
      {request.reason !== null && <p className="text-copy-13 text-text-secondary">{request.reason}</p>}
    </RequestCard>
  );
}
