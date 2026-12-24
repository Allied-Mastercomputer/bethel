import { storageKey } from "../../../lib/storage";
import { MessageCircleQuestionIcon, XIcon } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import { cn } from "@allied/ui/cn";
import { Button } from "@allied/ui/button";
import { IconButton } from "@allied/ui/icon-button";
import { Input } from "@allied/ui/input";
import type { Pending } from "../../model/pending";

type Question = Extract<Pending, { kind: "question" }>;

/** Where an unsent answer to a question is kept, per session and request. */
const draftKey = (session: string, id: number) => storageKey(`answer.${session}.${String(id)}`);

/** Long questions clamp to three lines with an Expand control. */
const LONG = 160;

/**
 * The question that owns the composer seat: an option answers at once, a custom answer is sent with Enter, Skip
 * records a blank answer; closing is not an answer (the transcript row reopens it). The custom answer is kept as a
 * draft per request. One lock covers every control.
 */
export function QuestionCard({
  session,
  request,
  onAnswer,
  onClose,
}: {
  readonly session: string;
  readonly request: Question;
  readonly onAnswer: (text: string) => void;
  readonly onClose: () => void;
}) {
  const { t } = useI18n();
  const key = draftKey(session, request.id);
  const [text, setText] = useState(() => localStorage.getItem(key) ?? "");
  const [sent, setSent] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const send = (answer: string) => {
    if (!sent) {
      setSent(true);
      localStorage.removeItem(key);
      onAnswer(answer);
    }
  };
  const submit: ComponentProps<"form">["onSubmit"] = (event) => {
    event.preventDefault();
    if (text.trim() !== "") {
      send(text.trim());
    }
  };
  const long = request.text.length > LONG;
  return (
    <section
      aria-label={t("transcript.question.title")}
      className="flex flex-col gap-stack-gap rounded-card border border-status-info-border bg-surface-ground p-inset-wide"
    >
      <header className="flex items-center gap-row-gap text-status-info-fg">
        <MessageCircleQuestionIcon aria-hidden className="size-icon" />
        <h2 className="text-label font-medium">{t("transcript.question.title")}</h2>
        <IconButton
          label={t("transcript.pending.close")}
          className="ml-auto size-control-sm"
          onClick={onClose}
        >
          <XIcon aria-hidden />
        </IconButton>
      </header>
      <p className={cn("text-body whitespace-pre-wrap", long && !expanded && "line-clamp-3")}>
        {request.text}
      </p>
      {long && !expanded && (
        <Button
          variant="link"
          size="sm"
          className="w-fit px-0"
          onClick={() => {
            setExpanded(true);
          }}
        >
          {t("transcript.question.expand")}
        </Button>
      )}
      {request.options.length > 0 && (
        <div className="flex flex-wrap gap-row-gap">
          {request.options.map((option) => (
            <Button
              key={option}
              variant="outline"
              disabled={sent}
              onClick={() => {
                send(option);
              }}
            >
              {option}
            </Button>
          ))}
        </div>
      )}
      <form onSubmit={submit} className="flex flex-wrap gap-row-gap">
        <Input
          aria-label={t("transcript.question.own")}
          placeholder={t("transcript.question.own")}
          value={text}
          disabled={sent}
          className="min-w-menu-width flex-1 [@media(pointer:coarse)]:text-body"
          onChange={(event) => {
            setText(event.target.value);
            if (event.target.value === "") {
              localStorage.removeItem(key);
            } else {
              localStorage.setItem(key, event.target.value);
            }
          }}
        />
        <Button type="submit" disabled={sent || text.trim() === ""}>
          {t("transcript.question.send")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={sent}
          onClick={() => {
            send("");
          }}
        >
          {t("transcript.question.skip")}
        </Button>
      </form>
    </section>
  );
}
