import { Button } from "@allied/ui/button";
import { IconButton } from "@allied/ui/icon-button";
import { Message } from "@allied/ui/message";
import { Textarea } from "@allied/ui/textarea";
import { CopyIcon, PencilIcon, Undo2Icon } from "lucide-react";
import { useState } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import type { TurnActions } from "./turn-actions";

/** The person's words of a turn. While the agent rests they can be edited in place and sent again, or undone. */
export function Prompt({
  text,
  before,
  editable,
  actions,
}: {
  readonly text: string;
  /** The place of the session before this prompt. */
  readonly before: number;
  readonly editable: boolean;
  readonly actions: TurnActions;
}) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<string | null>(null);
  const cancel = () => {
    setDraft(null);
  };
  if (draft !== null) {
    return (
      <div className="flex flex-col gap-row-gap">
        <Textarea
          aria-label={t("transcript.edit.field")}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
          }}
        />
        <div className="flex justify-end gap-inline-gap">
          <Button variant="ghost" size="sm" onClick={cancel}>
            {t("confirm.cancel")}
          </Button>
          <Button
            size="sm"
            disabled={draft.trim() === ""}
            onClick={() => {
              actions.editResend(before, draft.trim());
              cancel();
            }}
          >
            {t("transcript.edit.send")}
          </Button>
        </div>
      </div>
    );
  }
  return (
    <Message
      sender="user"
      actions={
        <>
          <IconButton
            size="icon-sm"
            label={t("transcript.copy")}
            onClick={() => {
              actions.copy(text);
            }}
          >
            <CopyIcon aria-hidden />
          </IconButton>
          {editable && (
            <>
              <IconButton
                size="icon-sm"
                label={t("transcript.edit")}
                onClick={() => {
                  setDraft(text);
                }}
              >
                <PencilIcon aria-hidden />
              </IconButton>
              <IconButton
                size="icon-sm"
                label={t("transcript.revert")}
                onClick={() => {
                  actions.revert(before);
                }}
              >
                <Undo2Icon aria-hidden />
              </IconButton>
            </>
          )}
        </>
      }
    >
      {text}
    </Message>
  );
}
