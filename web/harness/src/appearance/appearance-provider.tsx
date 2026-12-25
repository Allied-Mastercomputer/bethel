import { useCallback, useLayoutEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { AppearanceContext } from "./appearance-context";
import { applyAppearance, darkSchemeQuery, readAppearance, type Appearance, type AppearanceSchema } from "./settings";

function subscribeToSystemScheme(onChange: () => void): () => void {
  const query = window.matchMedia(darkSchemeQuery);
  query.addEventListener("change", onChange);
  return () => {
    query.removeEventListener("change", onChange);
  };
}

function systemPrefersDark(): boolean {
  return window.matchMedia(darkSchemeQuery).matches;
}

/** Holds the appearance, keeps it in local storage under the schema's key and on the root element. */
export function AppearanceProvider({
  schema,
  children,
}: {
  readonly schema: AppearanceSchema;
  readonly children: ReactNode;
}) {
  const [appearance, setAppearance] = useState(() => readAppearance(window.localStorage, schema));
  const systemDark = useSyncExternalStore(subscribeToSystemScheme, systemPrefersDark);

  useLayoutEffect(() => {
    applyAppearance(document.documentElement, appearance, systemDark);
  }, [appearance, systemDark]);

  useLayoutEffect(() => {
    window.localStorage.setItem(schema.storageKey, JSON.stringify(appearance));
  }, [appearance, schema.storageKey]);

  const update = useCallback((change: Partial<Appearance>) => {
    setAppearance((current) => ({ ...current, ...change }));
  }, []);

  const value = useMemo(() => ({ appearance, schema, update }), [appearance, schema, update]);
  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}