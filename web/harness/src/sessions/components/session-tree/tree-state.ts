import { storageKey } from "../../../lib/storage";
import { useCallback, useSyncExternalStore } from "react";

const treeKey = () => storageKey("tree");
const listeners = new Set<() => void>();

/** The keys of the collapsed groups, as stored on the device. */
function collapsed(): ReadonlySet<string> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(treeKey()) ?? "[]");
    return new Set(Array.isArray(stored) ? stored.filter((key) => typeof key === "string") : []);
  } catch {
    return new Set();
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Whether a tree group is expanded (the default) and the way to flip it; kept on the device. */
export function useExpanded(key: string): [boolean, () => void] {
  const expanded = useSyncExternalStore(subscribe, () => !collapsed().has(key));
  const toggle = useCallback(() => {
    const next = new Set(collapsed());
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    localStorage.setItem(treeKey(), JSON.stringify([...next]));
    for (const listener of listeners) {
      listener();
    }
  }, [key]);
  return [expanded, toggle];
}
