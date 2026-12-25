import { Button } from "@allied/ui/button";
import { Choicebox, ChoiceboxItem } from "@allied/ui/web/choicebox";
import { RequestCard } from "@allied/ui/request-card";
import { Textarea } from "@allied/ui/textarea";
import { useState } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import { storageKey } from "../../../lib/storage";
import type { Pending } from "../../model/pending";

/** Where an answer not sent yet is kept, per session and question. */
const draftKey = (session: string, id: number) => storageKey(`answer.${session}.${String(id)}`);

/** The agent asks the person: pick one of its answers, write another, or skip. What is written is kept until sent. */
export function QuestionRequest({
  session,
  request,
  onAnswer,
  onClose,
}: {
  readonly session: string;
  readonly request: Extract<Pending, { kind: "question" }>;
  /** Takes the answer; an empty one skips the question. */
  readonly onAnswer: (text: string) => void;
  readonly onClose: () => void;
}) {
  const { t } = useI18n();
  const key = draftKey(session, request.id);
  const [own, setOwn] = useState(() => localStorage.getItem(key) ?? "");
  const [picked, setPicked] = useState("");
  const [sent, setSent] = useState(false);
  const answer = own.trim() === "" ? picked : own.trim();
  const send = (text: string) => {
    setSent(true);
    localStorage.removeItem(key);
    onAnswer(text);
  };
  return (
    <RequestCard
      title={t("transcript.question.title")}
      closeLabel={t("transcript.pending.close")}
      onClose={onClose}
      actions={
        <>
          <Button size="sm" disabled={sent || answer === ""} onClick={() => { send(answer); }}>
            {t("transcript.question.send")}
          </Button>
          <Button size="sm" variant="ghost" disabled={sent} onClick={() => { send(""); }}>
            {t("transcript.question.skip")}
          </Button>
        </>
      }
    >
      <p className="max-h-menu-max-height overflow-y-auto text-copy-14 whitespace-pre-wrap text-text-primary">{request.text}</p>
      {request.options.length > 0 && (
        <Choicebox aria-label={request.text} value={picked} disabled={sent} onValueChange={setPicked}>
          {request.options.map((option) => (
            <ChoiceboxItem key={option} value={option} title={option} />
          ))}
        </Choicebox>
      )}
      <Textarea
        aria-label={t("transcript.question.own")}
        placeholder={t("transcript.question.own")}
        value={own}
        disabled={sent}
        onChange={({ target }) => {
          setOwn(target.value);
          localStorage.setItem(key, target.value);
        }}
      />
    </RequestCard>
  );
}