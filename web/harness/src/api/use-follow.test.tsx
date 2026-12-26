import { METHODS } from "../gen/methods.ts";
import type { Client, FollowHandlers, Mux, SessionFollowItem } from "../wire";
import { ApiError } from "../wire";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ApiProvider } from "./api-provider";
import { useFollow } from "./use-follow";

/** A multiplexer the test drives through the handlers the hook gave it. */
function fakeMux() {
  const handlers: FollowHandlers<SessionFollowItem>[] = [];
  const cancel = vi.fn();
  const follow = vi.fn(
    (_stream: string, _params: unknown, given: FollowHandlers<SessionFollowItem>) => {
      handlers.push(given);
      return { cancel };
    },
  );
  const mux = { follow, close: vi.fn() } as unknown as Mux;
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ApiProvider
      connection={{
        client: {} as Client,
        mux,
        status: { get: () => "open", subscribe: () => () => undefined },
        kinds: METHODS,
      }}
    >
      {children}
    </ApiProvider>
  );
  return { follow, handlers, cancel, wrapper };
}

const snapshot: SessionFollowItem = {
  type: "snapshot",
  row: {
    info: { id: "s2", title: "Draft", state: "running", model: null },
    workspace: null,
    pinned: false,
    archived: false,
    forked: null,
    updated: "2026-12-09T19:00:00+07:00",
    waiting: null,
    unread: false,
    settings: { model: null, effort: null, mode: null },
    usage: { tokens: { input: 0, output: 0, cache_read: 0, cache_write: 0 }, cost_micros: null },
  },
  events: [],
  queue: [],
};
const text = (value: string): SessionFollowItem => ({
  type: "event",
  at: "2026-12-09T19:00:01+07:00",
  event: { type: "text", text: value },
});

describe("useFollow", () => {
  it("collects the snapshot and the items in order", () => {
    const { handlers, wrapper } = fakeMux();
    const { result } = renderHook(() => useFollow("harness/session/follow", { session: "s2" }), {
      wrapper,
    });
    expect(result.current.status).toBe("connecting");
    act(() => {
      handlers[0]?.onItem(snapshot, 1);
      handlers[0]?.onItem(text("a"), 2);
    });
    expect(result.current).toMatchObject({ status: "live", items: [snapshot, text("a")] });
  });

  it("keeps its items across a resync and goes on after them", () => {
    const { handlers, wrapper } = fakeMux();
    const { result } = renderHook(() => useFollow("harness/session/follow", { session: "s2" }), {
      wrapper,
    });
    act(() => {
      handlers[0]?.onItem(snapshot, 1);
      handlers[0]?.onResync?.();
      handlers[0]?.onItem(text("b"), 2);
    });
    expect(result.current.items).toEqual([snapshot, text("b")]);
  });

  it("reports the stream's error and cancels it on unmount", () => {
    const { handlers, cancel, wrapper } = fakeMux();
    const { result, unmount } = renderHook(() => useFollow("harness/session/follow", { session: "s9" }), {
      wrapper,
    });
    const error = new ApiError({ code: "session/not-found", message: "no session named s9" });
    act(() => {
      handlers[0]?.onError?.(error);
    });
    expect(result.current).toMatchObject({ status: "failed", error });
    unmount();
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("starts over when its params change", () => {
    const { follow, handlers, wrapper } = fakeMux();
    const { result, rerender } = renderHook(
      ({ session }) => useFollow("harness/session/follow", { session }),
      { wrapper, initialProps: { session: "s1" } },
    );
    act(() => {
      handlers[0]?.onItem(snapshot, 1);
    });
    rerender({ session: "s2" });
    expect(result.current.items).toEqual([]);
    expect(follow).toHaveBeenLastCalledWith("harness/session/follow", { session: "s2" }, expect.anything());
  });
});
