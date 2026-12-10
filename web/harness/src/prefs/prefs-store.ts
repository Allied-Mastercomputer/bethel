import { storageKey } from "../lib/storage";
import { prefSchema, type PrefName, type Prefs, type PrefValue } from "./prefs-schema";

/** The client preferences in one storage record, read and written as a whole. */
export interface PrefsStore {
  readonly get: <N extends PrefName>(name: N) => PrefValue<N>;
  readonly set: <N extends PrefName>(name: N, value: PrefValue<N>) => void;
  readonly subscribe: (listener: () => void) => () => void;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function readRaw(storage: Pick<Storage, "getItem">, key: string): Record<string, unknown> {
  try {
    const stored: unknown = JSON.parse(storage.getItem(key) ?? "null");
    return isRecord(stored) ? stored : {};
  } catch {
    return {};
  }
}

/** The stored values, each checked against the schema; a missing or unknown value reads as its default. */
export function readPrefs(raw: Readonly<Record<string, unknown>>): Prefs {
  const pick = <N extends PrefName>(name: N): PrefValue<N> => {
    const spec = prefSchema[name];
    const value = raw[name];
    const choices: readonly unknown[] = spec.choices;
    return choices.includes(value) ? (value as PrefValue<N>) : spec.default;
  };
  return {
    workDetails: pick("workDetails"),
    collapseTiming: pick("collapseTiming"),
    foldedReplies: pick("foldedReplies"),
    proseSize: pick("proseSize"),
  };
}

/**
 * A preferences store over `storage` under `key`. Invalid stored values read as their defaults and are left as they
 * are until that preference is set; changes from other tabs arrive through the `storage` event.
 */
export function createPrefsStore(
  storage: Pick<Storage, "getItem" | "setItem">,
  key = storageKey("prefs"),
): PrefsStore {
  let raw = readRaw(storage, key);
  let prefs = readPrefs(raw);
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const listener of listeners) {
      listener();
    }
  };
  const reload = () => {
    raw = readRaw(storage, key);
    prefs = readPrefs(raw);
    notify();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === key) {
      reload();
    }
  };
  return {
    get: (name) => prefs[name],
    set: (name, value) => {
      raw = { ...raw, [name]: value };
      prefs = readPrefs(raw);
      storage.setItem(key, JSON.stringify(raw));
      notify();
    },
    subscribe: (listener) => {
      if (listeners.size === 0) {
        window.addEventListener("storage", onStorage);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          window.removeEventListener("storage", onStorage);
        }
      };
    },
  };
}
