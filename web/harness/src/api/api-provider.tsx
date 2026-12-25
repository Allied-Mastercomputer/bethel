import type { ReactNode } from "react";
import { ApiContext } from "./api-context";
import type { ApiConnection } from "./connection";

/** Gives the components below it the API connection the composition root made. */
export function ApiProvider({
  connection,
  children,
}: {
  readonly connection: ApiConnection;
  readonly children: ReactNode;
}) {
  return <ApiContext.Provider value={connection}>{children}</ApiContext.Provider>;
}