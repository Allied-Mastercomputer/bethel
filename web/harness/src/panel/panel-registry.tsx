import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { RegisteredPanelKind } from "./panel-types";

const PanelRegistryContext = createContext<ReadonlyMap<string, RegisteredPanelKind>>(new Map());

/** The tab kinds the right panel can open, given by the composition root. */
export function PanelRegistryProvider({
  kinds,
  children,
}: {
  readonly kinds: readonly RegisteredPanelKind[];
  readonly children: ReactNode;
}) {
  const byKind = useMemo(() => new Map(kinds.map((kind) => [kind.kind, kind])), [kinds]);
  return <PanelRegistryContext.Provider value={byKind}>{children}</PanelRegistryContext.Provider>;
}

/** The registered tab kinds, by kind. */
export function usePanelKinds(): ReadonlyMap<string, RegisteredPanelKind> {
  return useContext(PanelRegistryContext);
}