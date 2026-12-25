import { ErrorCard } from "@allied/ui/error-card";
import { Skeleton } from "@allied/ui/skeleton";
import { useSearchParams } from "react-router";
import { useApiErrorMessage } from "../../api/api-error";
import { PageCrumbs } from "../../frame/page-crumbs";
import { useWorkspaceCrumb } from "../../frame/use-workspace-crumb";
import { useI18n } from "../../i18n/i18n-context";
import { formatCost } from "../../lib/format";
import { useRequiredParams } from "../../lib/use-required-params";
import type { SessionUsage } from "../../wire";
import { SentPrompts } from "../components/conversation/sent-prompts";
import { Transcript } from "../components/conversation/transcript";
import { OpenRequest } from "../components/dock/open-request";
import { PromptComposer } from "../components/dock/prompt-composer";
import { PromptQueue } from "../components/dock/prompt-queue";
import { SessionSettings } from "../components/dock/session-settings";
import { useSessionsLabel } from "../use-sessions-label";
import { useConversation } from "../use-conversation";

/** What the conversation has used: the share of the model's context, and its cost. */
function UsageLine({ usage }: { readonly usage: SessionUsage }) {
  const { t, language } = useI18n();
  const { context, total } = usage;
  const parts = [
    context === null ? null : t("usage.percent", { percent: Math.round((context.used / context.limit) * 100) }),
    total.cost_micros === null ? null : formatCost(total.cost_micros, language),
  ].filter((part) => part !== null);
  return <p className="text-label-12 text-text-tertiary tabular-nums">{parts.join(t("list.separator"))}</p>;
}

/** One conversation: its turns, and under them the composer or what the agent waits for. */
export function SessionPage() {
  const workspaceCrumb = useWorkspaceCrumb();
  const message = useApiErrorMessage();
  const { id } = useRequiredParams("id");
  const [search] = useSearchParams();
  const list = useSessionsLabel();
  const conversation = useConversation(id);
  const { session, transcript, title, settings, choices, usage, echoes, actions } = conversation;
  const focus = Number(search.get("seq") ?? Number.NaN);

  return (
    <section aria-label={title} className="flex min-h-0 flex-1 flex-col">
      <PageCrumbs crumbs={[...workspaceCrumb, { label: list, to: "/sessions" }, { label: title }]} />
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
                  units={conversation.units}
                  settings={
                    settings &&
                    choices && <SessionSettings settings={settings} choices={choices} onChange={actions.configure} />
                  }
                  onTextChange={actions.keepDraft}
                  onMention={actions.mention}
                  onSend={actions.send}
                  onStop={actions.stop}
                />
              </OpenRequest>
              {usage !== null && <UsageLine usage={usage} />}
            </div>
          </div>
        </>
      )}
    </section>
  );
}