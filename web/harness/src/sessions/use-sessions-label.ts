import { useHarness } from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";

/** What the app calls its conversations as a place ("Conversations", "Talk to the studio"). */
export function useSessionsLabel(): string {
  const { t } = useI18n();
  const { sessionWords } = useHarness();
  return t(sessionWords?.list ?? "sessions.title");
}
