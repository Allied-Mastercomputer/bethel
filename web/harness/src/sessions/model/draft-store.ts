import { storageKey } from "../../lib/storage";
/** Where a session's unsent prompt is kept between visits. */
const keyOf = (session: string) => storageKey(`draft.${session}`);

/** Reads, writes and drops the unsent prompt of each session in the browser's storage. */
export const drafts = {
  load(session: string, storage: Storage = localStorage): string {
    return storage.getItem(keyOf(session)) ?? "";
  },
  save(session: string, text: string, storage: Storage = localStorage): void {
    if (text === "") {
      storage.removeItem(keyOf(session));
    } else {
      storage.setItem(keyOf(session), text);
    }
  },
};
