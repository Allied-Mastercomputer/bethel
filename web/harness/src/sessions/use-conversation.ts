import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { useHarness } from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";
import { useDebounced } from "../lib/use-debounced";
import { panelTab } from "../panel/panel-types";
import { usePanel } from "../panel/use-panel";
import type { SessionSettings } from "../wire";
import type { QueueActions } from "./components/dock/prompt-queue";
import type { Outgoing } from "./components/dock/prompt-composer";
import type { RequestActions } from "./components/dock/open-request";
import type { TurnActions } from "./components/conversation/turn-actions";
import { drafts } from "./model/draft-store";
import { liveEchoes, type Echo } from "./model/echoes";
import { fold, followed } from "./model/fold";
import { pendingRequests } from "./model/pending";
import { diffPanel } from "./panel";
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
} from "./queries";
import { useAcknowledge } from "./use-acknowledge";

const noMentions = () => [];

/** One session as its page shows it: its turns as they stream in, what waits for the reader, and every command. */
export function useConversation(id: string) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const panel = usePanel();
  const { useMentions = noMentions } = useHarness();
  const stream = useSessionStream(id);
  const session = followed(stream.items);
  const events = session?.events ?? [];
  const transcript = session === null ? null : fold(events, session.row.info, session.times);
  const running = transcript?.state === "running" || transcript?.state === "waiting";
  const workspace = session?.row.workspace ?? null;
  useAcknowledge(id, session?.row.unread ?? false);

  const [mention, setMention] = useState<string | null>(null);
  const units = useMentions(workspace, useDebounced(mention, 150));
  const commands = useSlashCommands(id);
  const choices = useChoices(id);
  const usage = useUsage(id, events.filter((event) => event.type === "usage").length);

  const prompt = usePrompt();
  const [echoes, setEchoes] = useState<readonly Echo[]>([]);
  const lastEcho = useRef(0);
  const drop = (echo: Echo) => {
    setEchoes((current) => current.filter((other) => other.id !== echo.id));
  };
  const send = (outgoing: Outgoing) => {
    const sent = prompt.run({ session: id, ...outgoing });
    if (outgoing.when === "queue" && running) {
      // the queue shows it, and a failure shows as a toast
      sent.catch(() => undefined);
      return;
    }
    const echo: Echo = { id: (lastEcho.current += 1), text: outgoing.text, after: events.length, failed: false };
    setEchoes((current) => [...current, echo]);
    sent.catch(() => {
      setEchoes((current) => current.map((other) => (other.id === echo.id ? { ...other, failed: true } : other)));
    });
  };

  const fork = useForkSession();
  const retry = useRetry();
  const revert = useRevert();
  const [putOff, setPutOff] = useState<ReadonlySet<string>>(new Set());
  const openRequest = (key: string) => {
    setPutOff((current) => new Set([...current].filter((other) => other !== key)));
  };
  const turns: TurnActions = {
    retry: () => void retry.run({ session: id }),
    revert: (before) => void revert.run({ session: id, at: before }),
    editResend: (before, text) => {
      void fork.run({ session: id, at: before, title: session?.row.info.title ?? id }).then(async (row) => {
        if (row) {
          await prompt.run({ session: row.info.id, text, when: "steer", attachments: [] });
          await navigate(`/sessions/${row.info.id}`);
        }
      });
    },
    copy: (text) => {
      void navigator.clipboard.writeText(text).then(() => toast(t("transcript.copied")));
    },
    openDiff: (seq) => {
      panel.open(panelTab(diffPanel, { session: id, seq }));
    },
    openRequest,
  };

  const approve = useApprove();
  const answer = useAnswer();
  const requests: RequestActions = {
    approve: (call, allow, scope) => void approve.run({ session: id, call, allow, scope }),
    answer: (question, text) => void answer.run({ session: id, question, text }),
    putOff: (key) => {
      setPutOff((current) => new Set(current).add(key));
    },
    open: openRequest,
  };

  const edit = useQueueEdit();
  const remove = useQueueRemove();
  const sendQueued = useQueueSend();
  const move = useQueueMove();
  const queue: QueueActions = {
    edit: (queued, text) => void edit.run({ session: id, id: queued, text }),
    remove: (queued) => void remove.run({ session: id, id: queued }),
    sendNow: (queued) => void sendQueued.run({ session: id, id: queued }),
    move: (queued, before) => void move.run({ session: id, id: queued, ...(before === null ? {} : { before }) }),
  };

  const cancel = useCancelTurn();
  const configure = useConfigure();
  return {
    error: stream.error,
    session,
    transcript,
    workspace,
    running,
    title: transcript?.info?.title ?? t("session.title"),
    usage: usage.data ?? null,
    pending: transcript === null ? [] : pendingRequests(transcript.turns),
    putOff,
    echoes: { shown: liveEchoes(echoes, events), drop },
    settings: configure.data ?? session?.row.settings,
    choices: choices.data,
    commands: commands.data ?? [],
    units: mention === null ? [] : units,
    draft: drafts.load(id),
    actions: {
      turns,
      requests,
      queue,
      send,
      stop: () => void cancel.run({ session: id }),
      configure: (settings: SessionSettings) => void configure.run({ session: id, settings }),
      mention: setMention,
      keepDraft: (text: string) => {
        drafts.save(id, text);
      },
    },
  };
}
