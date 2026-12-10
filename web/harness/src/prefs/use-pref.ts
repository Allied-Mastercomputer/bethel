import { useCallback, useSyncExternalStore } from "react";
import type { PrefName, PrefValue } from "./prefs-schema";
import { createPrefsStore, type PrefsStore } from "./prefs-store";

let store: PrefsStore | null = null;

/** The app's preferences store over `localStorage`, made on first use. */
export function prefsStore(): PrefsStore {
  store ??= createPrefsStore(localStorage);
  return store;
}

/** One client preference and the way to change it. */
export function usePref<N extends PrefName>(
  name: N,
): [PrefValue<N>, (value: PrefValue<N>) => void] {
  const prefs = prefsStore();
  const value = useSyncExternalStore(prefs.subscribe, () => prefs.get(name));
  const set = useCallback(
    (next: PrefValue<N>) => {
      prefs.set(name, next);
    },
    [prefs, name],
  );
  return [value, set];
}
