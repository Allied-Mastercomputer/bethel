import { ShieldQuestionIcon } from "lucide-react";
import { useI18n } from "../../../i18n/i18n-context";
import { Badge } from "@allied/ui/badge";
import { Button } from "@allied/ui/button";
import { approvalKey } from "../../model/pending";
import type { PartProps } from "./part-props";

/** An approval in the transcript: one row with its state; while it waits, "Open" brings its card to the composer seat. */
export function ApprovalPart({ part, actions }: PartProps<"approval">) {
  const { t } = useI18n();
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-row-gap py-item-padding-y text-label">
      <ShieldQuestionIcon aria-hidden className="size-icon shrink-0 text-harness-approval" />
      <span className="font-medium">{t("transcript.approval.title", { name: part.name })}</span>
      <span className="min-w-0 truncate font-mono text-caption text-muted-foreground">
        {part.detail}
      </span>
      {part.allowed === null ? (
        <>
          <Badge variant="waiting">{t("transcript.pending.waiting")}</Badge>
          <Button
            variant="link"
            size="sm"
            onClick={() => {
              actions.openPending?.(approvalKey(part.call));
            }}
          >
            {t("transcript.pending.open")}
          </Button>
        </>
      ) : (
        <Badge variant={part.allowed ? "success" : "warning"}>
          {t(part.allowed ? "transcript.approval.allowed" : "transcript.approval.denied")}
        </Badge>
      )}
    </div>
  );
}
