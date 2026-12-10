import type { ApiError, StreamName, Streams } from "../wire";
import { useEffect, useState } from "react";
import { useApi } from "./api-context";

/** Where a followed stream is: waiting for its snapshot, live, ended by the host, or failed. */
export type FollowStatus = "connecting" | "live" | "ended" | "failed";

/** What a screen sees of a stream: its items so far, in order, and its status. */
export interface FollowState<T> {
  readonly items: readonly T[];
  readonly status: FollowStatus;
  readonly error: ApiError | null;
}

interface Tagged<T> extends FollowState<T> {
  /** The stream and params these items belong to. */
  readonly key: string;
}

const initial: FollowState<never> = { items: [], status: "connecting", error: null };

/**
 * Follows `stream` with `params` over the API's multiplexer while the component is mounted. The first item is the
 * snapshot; after a gap or a lost connection the stream resumes after the last item, so the items stay in order.
 */
export function useFollow<S extends StreamName>(
  stream: S,
  params: Streams[S]["params"],
): FollowState<Streams[S]["item"]> {
  type Item = Streams[S]["item"];
  const { mux } = useApi();
  const paramsJson = JSON.stringify(params);
  const key = `${stream} ${paramsJson}`;
  const [state, setState] = useState<Tagged<Item>>(() => ({ key, ...initial }));

  useEffect(() => {
    const update = (change: (current: FollowState<Item>) => FollowState<Item>) => {
      setState((previous) => ({ key, ...change(previous.key === key ? previous : initial) }));
    };
    const subscription = mux.follow(stream, JSON.parse(paramsJson) as Streams[S]["params"], {
      onItem: (item) => {
        update((current) => ({ ...current, items: [...current.items, item], status: "live" }));
      },
      onEnd: () => {
        update((current) => ({ ...current, status: "ended" }));
      },
      onError: (error) => {
        update((current) => ({ ...current, status: "failed", error }));
      },
    });
    return () => {
      subscription.cancel();
    };
  }, [mux, stream, paramsJson, key]);

  return state.key === key ? state : initial;
}
