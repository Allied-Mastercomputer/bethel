import { createClient } from "@allied/remote";
import type { ApiConnection, StatusStore } from "@allied/harness-web/api/connection";
import { methodFixtures, streamFixtures } from "@allied/harness-web/fixtures";
import type { MuxStatus } from "@allied/harness-web/wire";
// the method table is generated beside the fixtures; the package exports only its types
import { METHODS } from "../../../harness/src/gen/methods.ts";

type Fixture = { examples: { args: unknown; result: unknown }[] };
type Stream = { scripts: { items: { seq: number; value: unknown }[] }[] };

/** The example whose arguments equal the call's, else the method's last example (the fullest one). */
function exampleFor(method: string, args: unknown) {
  const { examples } = (methodFixtures as unknown as Record<string, Fixture | undefined>)[method] ?? { examples: [] };
  const wanted = JSON.stringify(args);
  return examples.find((example) => JSON.stringify(example.args) === wanted) ?? examples.at(-1);
}

/** A `fetch` that answers every method from its fixture, as the host would. */
const fixtureFetch: typeof fetch = async (input, init) => {
  const method = String(input).replace(/^.*?\/mock\//, "");
  const request = JSON.parse(String(init?.body)) as { rpc_id: string; args: unknown };
  const result = exampleFor(method, request.args)?.result ?? {
    error: { code: "method_unavailable", message: method },
  };
  return new Response(JSON.stringify({ rpc_id: request.rpc_id, result }), {
    headers: { "content-type": "application/json" },
  });
};

/**
 * A connection whose methods answer from the fixtures and whose streams replay their first fixture script, at the
 * given connection state.
 */
export function mockConnection(state: MuxStatus = "open"): ApiConnection {
  const status: StatusStore = { get: () => state, subscribe: () => () => {} };
  const mux = {
    follow(stream: string, _params: unknown, handlers: { onItem(item: unknown, seq: number): void }) {
      const script = (streamFixtures as unknown as Record<string, Stream | undefined>)[stream]?.scripts[0];
      let cancelled = false;
      queueMicrotask(() => {
        for (const item of script?.items ?? []) {
          if (!cancelled) handlers.onItem(item.value, item.seq);
        }
      });
      return {
        cancel() {
          cancelled = true;
        },
      };
    },
    close() {},
  } as unknown as ApiConnection["mux"];
  const client = createClient(METHODS, { baseUrl: "http://storybook/mock", fetch: fixtureFetch });
  return { client: client as unknown as ApiConnection["client"], mux, status, kinds: METHODS };
}
