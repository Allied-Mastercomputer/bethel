import { createClient } from "@allied/remote";
import type { MethodKinds, Mux, MuxStatus } from "../wire";
import type { ApiConnection, StatusStore } from "./connection";

/** A method's fixture: its examples, each the args of a call and the result the host gives. */
export interface MethodExamples {
  readonly examples: readonly { readonly args: unknown; readonly result: unknown }[];
}

/** A method answered from what it is asked, where no example can be: what a search finds depends on what is typed. */
export type MethodAnswer = (args: unknown) => unknown;

/** A stream's fixture: its scripts, each the items a follow receives in order. */
export interface StreamScripts {
  readonly scripts: readonly { readonly items: readonly { readonly seq: number; readonly value: unknown }[] }[];
}

/** What a fixture connection answers from: the API's method kinds and its generated method and stream fixtures. */
export interface Fixtures {
  readonly kinds: MethodKinds;
  readonly methods: Readonly<Record<string, MethodExamples | MethodAnswer | undefined>>;
  readonly streams: Readonly<Record<string, StreamScripts | undefined>>;
}

/** Whether every field of `expected` is in `actual` with an equal value; `actual` may have more fields. */
function covers(expected: unknown, actual: unknown): boolean {
  if (Object.is(expected, actual)) {
    return true;
  }
  if (typeof expected !== "object" || expected === null || typeof actual !== "object" || actual === null) {
    return false;
  }
  if (Array.isArray(expected)) {
    return (
      Array.isArray(actual) &&
      expected.length === actual.length &&
      expected.every((value, index) => covers(value, actual[index]))
    );
  }
  // a command's request id is made anew for each call, so it tells no example from another
  return Object.entries(expected).every(
    ([name, value]) => name === "request_id" || covers(value, (actual as Record<string, unknown>)[name]),
  );
}

const size = (args: unknown) => (typeof args === "object" && args !== null ? Object.keys(args).length : 0);

/** The example whose args the call covers with the most fields; the first example when none fits. */
export function bestExample<T extends { readonly args: unknown }>(examples: readonly T[], args: unknown): T | undefined {
  const fitting = examples.filter((example) => covers(example.args, args));
  const best = fitting.reduce<T | undefined>(
    (found, example) => (found === undefined || size(example.args) > size(found.args) ? example : found),
    undefined,
  );
  return best ?? examples[0];
}

/**
 * A connection with no host behind it, for stories and tests: each method answers from the example its args match
 * best, a followed stream replays its first script, and the connection stays at `state`.
 */
export function fixtureConnection(fixtures: Fixtures, state: MuxStatus = "open"): ApiConnection {
  const fixtureFetch: typeof fetch = (input, init) => {
    const url = input instanceof Request ? input.url : input.toString();
    const method = url.replace(/^.*?\/fixtures\//, "");
    const call = JSON.parse(typeof init?.body === "string" ? init.body : "{}") as { rpc_id: string; args: unknown };
    const fixture = fixtures.methods[method];
    const answer =
      typeof fixture === "function" ? { ok: fixture(call.args) } : bestExample(fixture?.examples ?? [], call.args)?.result;
    const result = answer ?? { error: { code: "method/unknown", message: `no method named ${method}` } };
    return Promise.resolve(
      new Response(JSON.stringify({ rpc_id: call.rpc_id, result }), { headers: { "content-type": "application/json" } }),
    );
  };
  const status: StatusStore = { get: () => state, subscribe: () => () => undefined };
  const mux = {
    follow(stream: string, _params: unknown, handlers: { onItem: (item: unknown, seq: number) => void }) {
      let cancelled = false;
      queueMicrotask(() => {
        for (const item of fixtures.streams[stream]?.scripts[0]?.items ?? []) {
          if (!cancelled) {
            handlers.onItem(item.value, item.seq);
          }
        }
      });
      return {
        cancel: () => {
          cancelled = true;
        },
      };
    },
    close: () => undefined,
  } as unknown as Mux;
  const client = createClient(fixtures.kinds as never, { baseUrl: "http://fixtures.invalid/fixtures", fetch: fixtureFetch });
  return { client: client as unknown as ApiConnection["client"], mux, status, kinds: fixtures.kinds };
}
