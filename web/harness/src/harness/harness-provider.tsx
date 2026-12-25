import type { ReactNode } from "react";
import { HarnessContext, type HarnessConfig } from "./harness-context";

/** Gives the harness's components the app's configuration. */
export function HarnessProvider({
  config,
  children,
}: {
  readonly config: HarnessConfig;
  readonly children: ReactNode;
}) {
  return <HarnessContext.Provider value={config}>{children}</HarnessContext.Provider>;
}