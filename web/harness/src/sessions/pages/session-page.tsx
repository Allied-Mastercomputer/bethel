import { ErrorCard } from "@allied/ui/error-card";
import { Skeleton } from "@allied/ui/skeleton";
import { useSearchParams } from "react-router";
import { useApiErrorMessage } from "../../api/api-error";
import { PageCrumbs } from "../../frame/page-crumbs";
import { useWorkspaceCrumb } from "../../frame/use-workspace-crumb";
import { useHarness } from "../../harness/harness-context";
import { useRequiredParams } from "../../lib/use-required-params";
import { SentPrompts } from "../components/conversation/sent-prompts";
import { Transcript } from "../components/conversation/transcript";
import { OpenRequest } from "../components/dock/open-request";
import { PromptComposer } from "../components/dock/prompt-composer";
import { PromptQueue } from "../components/dock/prompt-queue";
import { answerOf } from "../model/turn-view";
import { useSessionsLabel } from "../use-sessions-label";
import { useConversation } from "../use-conversation";

/** One conversation: its turns, and under them the composer or what the agent waits for. */
export function SessionPage() {
  const workspaceCrumb = useWorkspaceCrumb();
  const message = useApiErrorMessage();
  const { id } = useRequiredParams("id");
  const [search] = useSearchParams();
  const list = useSessionsLabel();
  const conversation = useConversation(id);
  const { session, transcript, title, echoes, actions } = conversation;
  const Aside = useHarness().answer?.Aside;
  const newest = transcript?.turns.findLast((turn) => turn.end !== null && answerOf(turn) !== "");
  const focus = Number(search.get("seq") ?? Number.NaN);

  return (
    <div className="flex min-h-0 flex-1">
      <section aria-label={title} className="flex min-h-0 min-w-0 flex-1 flex-col">
        <PageCrumbs crumbs={[...workspaceCrumb, { label: list }, { label: title }]} />
        <h1 className="sr-only">{title}</h1>
        {conversation.error && (
          <ErrorCard title={message(conversation.error)} className="m-card-padding" />
        )}
        {!transcript && !conversation.error && <Skeleton className="m-card-padding h-placeholder-height" />}
        {session && transcript && (
          <>
            <Transcript
              key={id}
              transcript={transcript}
              workspace={conversation.workspace}
              focus={Number.isInteger(focus) ? focus : undefined}
              actions={actions.turns}
            >
              <SentPrompts
                echoes={echoes.shown}
                onRetry={(echo) => {
                  echoes.drop(echo);
                  actions.send({ text: echo.text, when: "steer", attachments: [] });
                }}
                onDrop={echoes.drop}
              />
            </Transcript>
            <div className="px-panel-padding pb-panel-padding md:px-card-padding">
              <div className="mx-auto flex w-full max-w-chat-width flex-col gap-row-gap">
                <PromptQueue queue={session.queue} actions={actions.queue} />
                <OpenRequest
                  session={id}
                  pending={conversation.pending}
                  putOff={conversation.putOff}
                  actions={actions.requests}
                >
                  <PromptComposer
                    key={id}
                    initialText={conversation.draft}
                    running={conversation.running}
                    commands={conversation.commands}
                    onTextChange={actions.keepDraft}
                    onSend={actions.send}
                    onStop={actions.stop}
                  />
                </OpenRequest>
              </div>
            </div>
          </>
        )}
      </section>
      {Aside !== undefined && newest !== undefined && (
        <Aside key={newest.seq} text={answerOf(newest)} workspace={conversation.workspace} />
      )}
    </div>
  );
}
