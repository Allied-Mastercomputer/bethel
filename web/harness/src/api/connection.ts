import { createClient, openMux, type Client, type MethodKinds, type Mux, type MuxStatus } from "../wire";

/** The multiplexer's connection state as an external store, read with `useSyncExternalStore`. */
export interface StatusStore {
  readonly get: () => MuxStatus;
  readonly subscribe: (listener: () => void) => () => void;
}

/**
 * What the app reaches the host through: the unary client, the stream multiplexer, the connection state and the
 * kind and risk of every method (the confirm policy reads them).
 */
export interface ApiConnection {
  readonly client: Client;
  readonly mux: Mux;
  readonly status: StatusStore;
  readonly kinds: MethodKinds;
}

/**
 * Connects to the API at `baseUrl`, an absolute `http(s)` URL such as `https://host/api`, whose methods `kinds`
 * lists (the API's generated `METHODS`); streams go over the WebSocket at `<baseUrl>/mux`.
 */
export function connectApi(kinds: MethodKinds, baseUrl: string): ApiConnection {
  const base = baseUrl.replace(/\/+$/, "");
  const listeners = new Set<() => void>();
  let current: MuxStatus = "connecting";
  const status: StatusStore = {
    get: () => current,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  const mux = openMux(`${base.replace(/^http/, "ws")}/mux`, {
    onStatus(next) {
      current = next;
      for (const listener of listeners) {
        listener();
      }
    },
  });
  return { client: createClient(kinds, base), mux, status, kinds };
}
