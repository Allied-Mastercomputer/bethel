import { METHODS } from "../gen/methods.ts";
import { ApiError, type Client, type Mux } from "../wire";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { ConfirmContext, type Ask } from "../confirm/confirm-context";
import { describe, expect, it, vi } from "vitest";
import { ApiProvider } from "./api-provider";
import { keys } from "./keys";
import { useCommand, type CommandParams } from "./use-command";

function setup(call: Client["call"], ask: Ask = () => Promise.resolve(true)) {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ApiProvider
      connection={{
        client: { call } as Client,
        mux: {} as Mux,
        status: { get: () => "open", subscribe: () => () => undefined },
        kinds: METHODS,
      }}
    >
      <ConfirmContext.Provider value={ask}>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </ConfirmContext.Provider>
    </ApiProvider>
  );
  return { queryClient, wrapper };
}

const params: CommandParams<"harness/session/prompt"> = {
  session: "s2",
  text: "go on",
  when: "steer",
  attachments: [],
};

describe("useCommand", () => {
  it("sends a retry with the same request_id and a new command with a fresh one", async () => {
    const call = vi
      .fn<Client["call"]>()
      .mockRejectedValueOnce(new ApiError({ code: "transport/failed", message: "offline" }))
      .mockResolvedValue({ request_id: "r-1" });
    const { wrapper } = setup(call);
    const { result } = renderHook(() => useCommand("harness/session/prompt"), { wrapper });

    await act(async () => {
      await result.current.run(params).catch(() => undefined);
    });
    await act(async () => {
      await result.current.retry();
    });
    await act(async () => {
      await result.current.run(params);
    });

    const ids = call.mock.calls.map(([, sent]) => (sent as { request_id: string }).request_id);
    expect(ids).toHaveLength(3);
    expect(ids[1]).toBe(ids[0]);
    expect(ids[2]).not.toBe(ids[0]);
    expect(call).toHaveBeenCalledWith("harness/session/prompt", { ...params, request_id: ids[0] });
  });

  it("refetches the queries it changed", async () => {
    const { queryClient, wrapper } = setup(
      vi.fn<Client["call"]>().mockResolvedValue({ request_id: "r-1" }),
    );
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    const { result } = renderHook(
      () => useCommand("harness/session/prompt", { invalidates: () => [keys.session.all()] }),
      { wrapper },
    );
    await act(async () => {
      await result.current.run(params);
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["session"] });
  });

  it("asks before a command that loses work and sends nothing on no", async () => {
    const call = vi.fn<Client["call"]>().mockResolvedValue({ request_id: "r-1" });
    const ask = vi.fn<Ask>().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const { wrapper } = setup(call, ask);
    const { result } = renderHook(
      () =>
        useCommand("harness/session/delete", {
          confirm: () => ({ title: "Delete?", description: "Gone for good.", action: "Delete" }),
        }),
      { wrapper },
    );
    await act(async () => {
      expect(await result.current.run({ session: "s1" })).toBeUndefined();
    });
    expect(call).not.toHaveBeenCalled();
    await act(async () => {
      await result.current.run({ session: "s1" });
    });
    expect(ask).toHaveBeenLastCalledWith({
      title: "Delete?",
      description: "Gone for good.",
      action: "Delete",
      destructive: true,
    });
    expect(call).toHaveBeenCalledOnce();
  });

  it("sends a prompt without asking", async () => {
    const ask = vi.fn<Ask>();
    const { wrapper } = setup(
      vi.fn<Client["call"]>().mockResolvedValue({ request_id: "r-1" }),
      ask,
    );
    const { result } = renderHook(() => useCommand("harness/session/prompt"), { wrapper });
    await act(async () => {
      await result.current.run(params);
    });
    expect(ask).not.toHaveBeenCalled();
  });
});