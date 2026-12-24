import { useContext } from "react";
import { ApiError, TRANSPORT_FAILED } from "../wire";
import { HarnessContext } from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";
import type { PlainMessageKey } from "../i18n/messages";

/** The message of every error code the harness itself knows: the wire's own, the session methods' and the model settings'.
 * `settings/refused` and the other project codes are not here: only the host's own message says what was wrong. */
const harnessMessages: Readonly<Record<string, PlainMessageKey>> = {
  [TRANSPORT_FAILED]: "apiError.transport",
  "request/invalid": "apiError.requestInvalid",
  "method/unknown": "apiError.methodUnknown",
  "method/unavailable": "apiError.methodUnavailable",
  "protocol/mismatch": "apiError.protocolMismatch",
  internal: "apiError.internal",
  "session/not-found": "apiError.sessionNotFound",
  "session/busy": "apiError.sessionBusy",
  "queue/not-found": "apiError.queueNotFound",
  "runner/not-found": "apiError.runnerNotFound",
  "profile/not-found": "apiError.profileNotFound",
  "settings/stale": "apiError.settingsStale",
  "project/not-found": "apiError.projectNotFound",
  "project/missing": "apiError.projectMissing",
  "project/stale": "apiError.projectStale",
};

/**
 * Turns an error into the reader's text: a known code's message (the harness's, then the app's
 * `errorMessages`), else the code and the host's English message.
 */
export function useApiErrorMessage(): (error: unknown) => string {
  const { t } = useI18n();
  const appMessages = useContext(HarnessContext)?.errorMessages;
  return (error) => {
    if (error instanceof ApiError) {
      const key = appMessages?.[error.code] ?? harnessMessages[error.code];
      return key === undefined ? `${error.code}: ${error.message}` : t(key);
    }
    return error instanceof Error ? error.message : String(error);
  };
}
