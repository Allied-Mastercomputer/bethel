import { useHarness } from "../../../harness/harness-context";
import { useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { useApiErrorMessage } from "../../../api/api-error";
import { PageCrumbs, type PageCrumb } from "../../../frame/page-crumbs";
import { useI18n } from "../../../i18n/i18n-context";
import { panelTab } from "../../../panel/panel-types";
import { usePanel } from "../../../panel/use-panel";
import { useDebounced } from "../../../lib/use-debounced";
import { PageHeader } from "@allied/ui/page";
import { Skeleton } from "@allied/ui/skeleton";
import { Composer, type Outgoing } from "../composer/composer";
import { QueueList } from "../composer/queue-list";
import { SessionChips } from "../session-chips";
import { SessionStateBadge } from "../session-state-badge";
import type { TranscriptActions } from "../transcript/part-props";
import { Transcript } from "../transcript/transcript";
import { drafts } from "../../model/draft-store";
import { fold, followed } from "../../model/fold";
import { EchoList } from "../composer/echo-list";
import { ModelSeat } from "../composer/model-seat";
import { ComposerSeat } from "../composer/seat";
import { StatsDock } from "../composer/stats-dock";
import { liveEchoes, type Echo } from "../../model/echoes";
import { pendingRequests } from "../../model/pending";
import { activityOf } from "../../model/stats";
import { diffPanel } from "../../panel";
import { useAcknowledge } from "../../use-acknowledge";
import {
  useAnswer,
  useApprove,
  useCancelTurn,
  useChoices,
  useConfigure,
  useForkSession,
  usePrompt,
  useQueueEdit,
  useQueueMove,
  useQueueRemove,
  useQueueSend,
  useRetry,
  useRevert,
  useSessionStream,
  useSlashCommands,
  useUsage,
} from "../../queries";

const noMentions = () => [];

/**
 * A session's conversation: its header, the transcript as it streams in, the echoes of prompts on their way, and the
 * composer seat with the dock. The session page and the book studio host it; `description` goes under the title and
 * `toolbar` sits above the composer (the studio's quick actions).
 */
export function SessionConversation({
  session: id,
  focus = Number.NaN,
  description,
  toolbar,
  trail,
}: {
  readonly session: string;
  /** The event to scroll to and highlight. */
  readonly focus?: number;
  readonly description?: string;
  readonly toolbar?: ReactNode;
  /** The way to a page that is this conversation alone; the header shows it with the session's title at its end. */
  readonly trail?: readonly PageCrumb[];
}) {
  const { t } = useI18n();
  const message = useApiErrorMessage();
  const navigate = useNavigate();
  const stream = useSessionStream(id);
  const session = followed(stream.items);
  const transcript =
    session === null ? null : fold(session.events, session.row.info, session.times);
  useAcknowledge(id, session?.row.unread ?? false);
  const approve = useApprove();
  const answer = useAnswer();
  const retry = useRetry();
  const revert = useRevert();
  const fork = useForkSession();
  const prompt = usePrompt();
  const cancel = useCancelTurn();
  const queueEdit = useQueueEdit();
  const queueRemove = useQueueRemove();
  const queueSend = useQueueSend();
  const queueMove = useQueueMove();
  const [echoes, setEchoes] = useState<readonly Echo[]>([]);
  const echoId = useRef(0);
  const commands = useSlashCommands(id);
  const [mention, setMention] = useState<string | null>(null);
  const units = (useHarness().useMentions ?? noMentions)(
    session?.row.workspace ?? null,
    useDebounced(mention, 150),
  );
  const choices = useChoices(id);
  const configure = useConfigure();
  const usage = useUsage(id, session?.events.filter((event) => event.type === "usage").length ?? 0);
  const settings = configure.data ?? session?.row.settings;
  const running =
    transcript !== null && (transcript.state === "running" || transcript.state === "waiting");

  const panel = usePanel();
  const send = (outgoing: Outgoing) => {
    const echo: Echo | null =
      outgoing.when === "queue" && running
        ? null
        : {
            id: (echoId.current += 1),
            text: outgoing.text,
            after: session?.events.length ?? 0,
            failed: false,
          };
    if (echo !== null) {
      setEchoes((current) => [...current, echo]);
    }
    prompt.run({ session: id, ...outgoing }).catch(() => {
      if (echo !== null) {
        setEchoes((current) =>
          current.map((item) => (item.id === echo.id ? { ...item, failed: true } : item)),
        );
      }
    });
  };
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const actions: TranscriptActions = {
    openDiff: (seq) => {
      panel.open(panelTab(diffPanel, { session: id, seq }));
    },
    openPending: (key) => {
      setClosed((current) => {
        const next = new Set(current);
        next.delete(key);
        return next;
      });
    },
    retry: () => void retry.run({ session: id }),
    revert: (before) => void revert.run({ session: id, at: before }),
    editResend: (before, text) => {
      void fork
        .run({ session: id, at: before, title: session?.row.info.title ?? id })
        .then(async (row) => {
          if (row) {
            await prompt.run({ session: row.info.id, text, when: "steer", attachments: [] });
            await navigate(`/sessions/${row.info.id}`);
          }
        });
    },
    copy: (text) => {
      void navigator.clipboard.writeText(text).then(() => toast(t("transcript.copied")));
    },
  };

  return (
    <>
      {trail !== undefined && (
        <PageCrumbs crumbs={[...trail, { label: transcript?.info?.title ?? t("session.title") }]} />
      )}
      <PageHeader
        title={transcript?.info?.title ?? t("session.title")}
        description={description ?? t("session.description", { id })}
      >
        {transcript && <SessionStateBadge state={transcript.state} />}
      </PageHeader>
      {stream.error && (
        <p role="alert" className="text-body text-status-danger-fg">
          {message(stream.error)}
        </p>
      )}
      {!transcript && !stream.error && <Skeleton className="h-placeholder-height" />}
      {transcript?.turns.length === 0 && (
        <p className="text-body text-text-tertiary">{t("transcript.empty")}</p>
      )}
      {transcript && (
        <Transcript
          transcript={transcript}
          actions={actions}
          book={session?.row.workspace ?? null}
          {...(Number.isInteger(focus) ? { focus } : {})}
        />
      )}
      {session && (
        <EchoList
          echoes={liveEchoes(echoes, session.events)}
          onRetry={(echo) => {
            setEchoes((current) => current.filter((item) => item.id !== echo.id));
            send({ text: echo.text, when: "steer", attachments: [] });
          }}
          onDrop={(echo) => {
            setEchoes((current) => current.filter((item) => item.id !== echo.id));
          }}
        />
      )}
      {session && (
        <div className="sticky bottom-0 -mx-(--spacing-padding-x) mt-auto flex flex-col gap-row-gap bg-surface-ground px-(--spacing-padding-x) pt-inset pb-[max(env(safe-area-inset-bottom),var(--spacing-stack-gap))] md:-mx-region-gap md:px-card-padding">
          <div className="flex flex-wrap items-center justify-between gap-row-gap">
            {settings && choices.data && (
              <div className="flex flex-wrap items-center gap-row-gap">
                <ModelSeat
                  settings={settings}
                  choices={choices.data}
                  onChange={(next) => void configure.run({ session: id, settings: next })}
                />
                <SessionChips
                  settings={settings}
                  choices={choices.data}
                  onChange={(next) => void configure.run({ session: id, settings: next })}
                />
              </div>
            )}
            <StatsDock activity={activityOf(transcript?.turns ?? [])} usage={usage.data ?? null} />
          </div>
          {toolbar}
          <QueueList
            queue={session.queue}
            onEdit={(queued, text) => void queueEdit.run({ session: id, id: queued, text })}
            onRemove={(queued) => void queueRemove.run({ session: id, id: queued })}
            onSendNow={(queued) => void queueSend.run({ session: id, id: queued })}
            onMove={(queued, before) =>
              void queueMove.run({
                session: id,
                id: queued,
                ...(before === null ? {} : { before }),
              })
            }
          />
          <ComposerSeat
            session={id}
            pending={transcript === null ? [] : pendingRequests(transcript.turns)}
            closed={closed}
            onApprove={(call, allow, scope) =>
              void approve.run({ session: id, call, allow, scope })
            }
            onAnswer={(question, text) => void answer.run({ session: id, question, text })}
            onClose={(key) => {
              setClosed((current) => new Set(current).add(key));
            }}
            onOpen={(key) => {
              actions.openPending?.(key);
            }}
          >
            <Composer
              key={id}
              initialText={drafts.load(id)}
              running={running}
              commands={commands.data ?? []}
              units={mention === null ? [] : units}
              onTextChange={(text) => {
                drafts.save(id, text);
              }}
              onMentionQuery={setMention}
              onSend={(outgoing) => {
                send(outgoing);
              }}
              onCancel={() => void cancel.run({ session: id })}
            />
          </ComposerSeat>
        </div>
      )}
    </>
  );
}
