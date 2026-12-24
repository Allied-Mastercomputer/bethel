import type { SessionListParams } from "../wire";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useApi } from "../api/api-context";
import { keys } from "../api/keys";
import { useCommand } from "../api/use-command";
import { useFollow } from "../api/use-follow";
import { useI18n } from "../i18n/i18n-context";

/** What narrows the session list: a search and a workspace (a book). */
export type SessionFilter = Omit<SessionListParams, "cursor" | "limit">;

/** The sessions matching `filter`, page after page as the reader asks for more. */
export function useSessions(filter: SessionFilter) {
  const { client } = useApi();
  return useInfiniteQuery({
    queryKey: keys.session.list(filter),
    queryFn: ({ pageParam }) =>
      client.harness.session.list(pageParam === null ? filter : { ...filter, cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.next ?? null,
  });
}

/** A book's sessions, the latest change first (the first page). */
export function useBookSessions(book: string) {
  const { client } = useApi();
  return useQuery({
    queryKey: keys.session.list({ workspace: book }),
    queryFn: () => client.harness.session.list({ workspace: book }),
    select: (page) =>
      page.items
        .filter((row) => row.workspace === book)
        .toSorted((a, b) => Date.parse(b.updated) - Date.parse(a.updated)),
  });
}

/** A session's events so far, oldest first (the first page). */
export function useSessionHistory(session: string) {
  const { client } = useApi();
  return useQuery({
    queryKey: keys.session.history(session),
    queryFn: () => client.harness.session.history({ session }),
  });
}

/** One session's live stream: its snapshot, then each event as it happens. */
export function useSessionStream(session: string) {
  return useFollow("harness/session/follow", { session });
}

const refreshLists = () => [keys.session.lists()];

/** Opens a new session. */
export function useOpenSession() {
  return useCommand("harness/session/open", { invalidates: refreshLists });
}

/** Renames a session. */
export function useRenameSession() {
  return useCommand("harness/session/rename", { invalidates: refreshLists });
}

/** Pins or unpins a session. */
export function usePinSession() {
  return useCommand("harness/session/pin", { invalidates: refreshLists });
}

/** Marks a session read or unread. */
export function useMarkSession() {
  return useCommand("harness/session/mark", { invalidates: refreshLists });
}

/** Forks a session at an event. */
export function useForkSession() {
  return useCommand("harness/session/fork", { invalidates: refreshLists });
}

/** Allows or denies a tool call. */
export function useApprove() {
  return useCommand("harness/session/approve");
}

/** Answers the agent's question. */
export function useAnswer() {
  return useCommand("harness/session/answer");
}

/** Runs the last prompt again. */
export function useRetry() {
  return useCommand("harness/session/retry");
}

/** Undoes a session back to an event, after the reader confirms. */
export function useRevert() {
  const { t } = useI18n();
  return useCommand("harness/session/revert", {
    confirm: () => ({
      title: t("transcript.revert.title"),
      description: t("transcript.revert.description"),
      action: t("transcript.revert.action"),
    }),
  });
}

/** Sends a prompt; the session's stream shows what follows. */
export function usePrompt() {
  return useCommand("harness/session/prompt");
}

/** The slash commands of a session. */
export function useSlashCommands(session: string) {
  const { client } = useApi();
  return useQuery({
    queryKey: keys.session.commands(session),
    queryFn: () => client.harness.session.commands({ session }),
    staleTime: Number.POSITIVE_INFINITY,
  });
}


/** Stops the turn in flight after the reader confirms. */
export function useCancelTurn() {
  const { t } = useI18n();
  return useCommand("harness/session/cancel", {
    confirm: () => ({
      title: t("composer.cancel.title"),
      description: t("composer.cancel.description"),
      action: t("composer.cancel.action"),
    }),
  });
}

/** The models, efforts and modes a session may pick. */
export function useChoices(session: string) {
  const { client } = useApi();
  return useQuery({
    queryKey: keys.session.choices(session),
    queryFn: () => client.harness.session.choices({ session }),
    staleTime: Number.POSITIVE_INFINITY,
  });
}

/**
 * A session's tokens, cost and context, per turn and in total. `turns` counts the usage events seen so far, so a
 * new one refetches while the last answer stays on screen.
 */
export function useUsage(session: string, turns: number) {
  const { client } = useApi();
  return useQuery({
    queryKey: [...keys.session.usage(session), turns],
    queryFn: () => client.harness.session.usage({ session }),
    placeholderData: keepPreviousData,
  });
}

/** Sets the model, effort and mode of a session's next turns. */
export function useConfigure() {
  return useCommand("harness/session/configure", { invalidates: refreshLists });
}

/** Changes a queued prompt. */
export function useQueueEdit() {
  return useCommand("harness/session/queue-edit");
}

/** Sends a queued prompt now, as a steer of the turn in flight. */
export function useQueueSend() {
  return useCommand("harness/session/queue-send");
}

/** Moves a queued prompt before another one, or to the end. */
export function useQueueMove() {
  return useCommand("harness/session/queue-move");
}

/** Takes a prompt out of the queue. */
export function useQueueRemove() {
  return useCommand("harness/session/queue-remove");
}

/** Deletes a session after the reader confirms. */
export function useDeleteSession() {
  const { t } = useI18n();
  return useCommand("harness/session/delete", {
    invalidates: refreshLists,
    confirm: () => ({
      title: t("sessions.delete.title"),
      description: t("sessions.delete.description"),
      action: t("sessions.delete.action"),
    }),
  });
}
