import { useSyncExternalStore } from "react";
import { useMatch } from "react-router";
import { storageKey } from "./storage";

/** The workspace a person works in: the one of the address, else the last one opened on this device. */
export interface OpenWorkspace {
  /** Its id; null before one is opened. */
  readonly useId: () => string | null;
  /** Remembers it for the pages that name none (the conversations, the settings); null forgets it. */
  readonly remember: (id: string | null) => void;
}

/** The open workspace of an app whose workspace pages sit under `path` (`/books/:book/*`), read from its `param`. */
export function openWorkspace(path: string, param: string): OpenWorkspace {
  const key = () => storageKey("workspace");
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  return {
    useId: () => {
      const named = useMatch(path)?.params[param];
      const remembered = useSyncExternalStore(subscribe, () => localStorage.getItem(key()));
      return named ?? remembered;
    },
    remember: (id) => {
      if (localStorage.getItem(key()) === id) {
        return;
      }
      if (id === null) {
        localStorage.removeItem(key());
      } else {
        localStorage.setItem(key(), id);
      }
      for (const listener of listeners) {
        listener();
      }
    },
  };
}
