import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useApi } from "../api/api-context";
import { keys } from "../api/keys";
import type { Streams } from "../wire";

/** What changed on the host, as the app's API names it. */
export type Change = Streams["harness/changes/follow"]["item"]["change"];

/** The harness's own queries a change makes stale. */
function staleAfter(change: Change): readonly QueryKey[] {
  switch (change.type) {
    case "run":
      return [keys.run.all()];
    case "session":
    case "session_gone":
      return [keys.session.lists()];
    case "settings":
      return [keys.settings.all(), keys.model.all()];
    case "projects":
      return [keys.project.list(), keys.project.reviews()];
    case "own":
      return [keys.search.all()];
    default:
      // a harness without a screen for it, or a change of a later version
      return [];
  }
}

/**
 * Follows what changes on the host, whoever changed it, and has what is shown read again: one query or a few for a
 * change, everything where some were missed while the connection was lost. Shows nothing.
 */
export function LiveChanges({
  alsoStale,
}: {
  /** The app's queries a change makes stale, beside the harness's. */
  readonly alsoStale: (change: Change) => readonly QueryKey[];
}) {
  const { mux } = useApi();
  const queryClient = useQueryClient();
  const latest = useRef(alsoStale);
  useEffect(() => {
    latest.current = alsoStale;
  });
  useEffect(() => {
    let mark: string | null = null;
    const subscription = mux.follow(
      "harness/changes/follow",
      {},
      {
        onItem: (item) => {
          const missed = item.change.type === "ready" && mark !== null && mark !== item.mark;
          mark = item.mark;
          if (missed) {
            void queryClient.invalidateQueries();
          }
          for (const queryKey of [...staleAfter(item.change), ...latest.current(item.change)]) {
            void queryClient.invalidateQueries({ queryKey });
          }
        },
      },
    );
    return () => {
      subscription.cancel();
    };
  }, [mux, queryClient]);
  return null;
}
