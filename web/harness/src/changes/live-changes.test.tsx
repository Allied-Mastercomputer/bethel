import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiProvider } from "../api/api-provider";
import { keys } from "../api/keys";
import { METHODS } from "../gen/methods.ts";
import type { Client, FollowHandlers, Mux, Streams } from "../wire";
import { LiveChanges } from "./live-changes";

type Item = Streams["harness/changes/follow"]["item"];

function setup() {
  let handlers: FollowHandlers<Item> | undefined;
  const cancel = vi.fn();
  const follow = (_stream: string, _params: unknown, given: FollowHandlers<Item>) => {
    handlers = given;
    return { cancel };
  };
  const queryClient = new QueryClient();
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  const view = render(
    <ApiProvider
      connection={{
        client: {} as Client,
        mux: { follow, close: vi.fn() } as unknown as Mux,
        status: { get: () => "open", subscribe: () => () => undefined },
        kinds: METHODS,
      }}
    >
      <QueryClientProvider client={queryClient}>
        <LiveChanges alsoStale={(change) => (change.type === "own" ? [["notes", change.workspace]] : [])} />
      </QueryClientProvider>
    </ApiProvider>,
  );
  const tell = (mark: string, change: unknown) => {
    handlers?.onItem({ mark, change } as Item, 1);
    const told = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    invalidate.mockClear();
    return told;
  };
  return { tell, cancel, view };
}

describe("LiveChanges", () => {
  it("has what a change touches read again", () => {
    const { tell } = setup();
    expect(tell("1", { type: "ready" })).toEqual([]);
    expect(tell("2", { type: "settings", workspace: null })).toEqual([keys.settings.all(), keys.model.all()]);
    expect(tell("3", { type: "session_gone", session: "s1", workspace: null })).toEqual([keys.session.lists()]);
    expect(tell("4", { type: "own", workspace: "garden", own: "pages" })).toEqual([
      keys.search.all(),
      ["notes", "garden"],
    ]);
    expect(tell("5", { type: "something-later" })).toEqual([]);
  });

  it("reads everything again only when changes were missed", () => {
    const { tell } = setup();
    tell("7", { type: "ready" });
    expect(tell("7", { type: "ready" })).toEqual([]);
    expect(tell("9", { type: "ready" })).toEqual([undefined]);
  });

  it("stops following with the app", () => {
    const { cancel, view } = setup();
    view.unmount();
    expect(cancel).toHaveBeenCalledOnce();
  });
});
