import type { MuxStatus } from "../wire";
import { createContext, useContext, useSyncExternalStore } from "react";
import type { ApiConnection } from "./connection";

export const ApiContext = createContext<ApiConnection | null>(null);

/** The API connection; only inside an `ApiProvider`. */
export function useApi(): ApiConnection {
  const value = useContext(ApiContext);
  if (!value) {
    throw new Error("useApi needs an ApiProvider above it.");
  }
  return value;
}

/** The state of the connection to the host. */
export function useConnectionStatus(): MuxStatus {
  const { status } = useApi();
  return useSyncExternalStore(status.subscribe, status.get);
}
