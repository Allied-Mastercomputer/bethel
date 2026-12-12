import { ShieldQuestionIcon, XIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import { Button } from "@allied/ui/button";
import { IconButton } from "@allied/ui/icon-button";
import type { Pending } from "../../model/pending";

type Approval = Extract<Pending, { kind: "approval" }>;

/** Whether a key press belongs to a field outside the card (typing there must not answer). */
function typingElsewhere(event: KeyboardEvent, card: HTMLElement | null): boolean {
  const target = event.target;
  if (!(target instanceof HTMLElement) || card?.contains(target)) {
    return false;
  }
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/**
 * The approval that owns the composer seat: Enter allows once, Escape denies; "Always allow" is the primary button
 * but needs a press. Keyboard and pointer share one lock: after the first answer every control is off.
 */
export function ApprovalCard({
  request,
  onDecide,
  onClose,
}: {
  readonly request: Approval;
  readonly onDecide: (allow: boolean, scope: "once" | "always") => void;
  readonly onClose: () => void;
}) {
  const { t } = useI18n();
  const [sent, setSent] = useState(false);
  const [card, setCard] = useState<HTMLElement | null>(null);
  const decide = (allow: boolean, scope: "once" | "always") => {
    if (!sent) {
      setSent(true);
      onDecide(allow, scope);
    }
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.isComposing || typingElsewhere(event, card) || sent) {
        return;
      }
      if (event.key === "Enter" && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        setSent(true);
        onDecide(true, "once");
      } else if (event.key === "Escape") {
        event.preventDefault();
        setSent(true);
        onDecide(false, "once");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [card, sent, onDecide]);
  const title = t("transcript.approval.title", { name: request.name });
  return (
    <section
      ref={setCard}
      aria-label={title}
      className="flex flex-col gap-stack-gap rounded-card border border-harness-approval bg-background p-inset-wide"
    >
      <header className="flex items-center gap-row-gap">
        <ShieldQuestionIcon aria-hidden className="size-icon text-harness-approval" />
        <h2 className="text-label font-medium">{title}</h2>
        <IconButton
          label={t("transcript.pending.close")}
          className="ml-auto size-control-sm"
          onClick={onClose}
        >
          <XIcon aria-hidden />
        </IconButton>
      </header>
      <p className="font-mono text-caption break-words">{request.detail}</p>
      {request.reason !== null && (
        <p className="text-caption text-muted-foreground">{request.reason}</p>
      )}
      <p className="text-caption text-muted-foreground">{t("transcript.approval.keys")}</p>
      <div className="flex flex-wrap gap-row-gap">
        <Button
          disabled={sent}
          onClick={() => {
            decide(true, "always");
          }}
        >
          {t("transcript.approval.always")}
        </Button>
        <Button
          variant="outline"
          disabled={sent}
          onClick={() => {
            decide(true, "once");
          }}
        >
          {t("transcript.approval.once")}
        </Button>
        <Button
          variant="ghost"
          disabled={sent}
          onClick={() => {
            decide(false, "once");
          }}
        >
          {t("transcript.approval.deny")}
        </Button>
      </div>
    </section>
  );
}
