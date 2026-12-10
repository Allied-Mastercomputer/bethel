import { useEffect, useRef } from "react";
import { shouldAcknowledge } from "./model/acknowledge";
import { useMarkSession } from "./queries";

/**
 * Marks an open session read once the author can see it: the session is unread and the page is visible and focused;
 * it checks again when the page comes back into view or focus, and sends at most once per session and unread spell.
 */
export function useAcknowledge(session: string, unread: boolean): void {
  const { run } = useMarkSession();
  const latest = useRef(run);
  useEffect(() => {
    latest.current = run;
  });
  useEffect(() => {
    if (!unread) {
      return;
    }
    let sent = false;
    const check = () => {
      if (
        !sent &&
        shouldAcknowledge(unread, document.visibilityState === "visible", document.hasFocus())
      ) {
        sent = true;
        void latest.current({ session, unread: false });
      }
    };
    check();
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [session, unread]);
}
