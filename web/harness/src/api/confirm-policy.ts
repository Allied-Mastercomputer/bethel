import type { MethodKinds, MethodName } from "../wire";

/**
 * Commands whose own button is the confirmation: the reader just wrote the prompt they send, so a second question
 * would only slow the conversation down.
 */
export const SENDING_IS_CONFIRM = ["harness/session/prompt", "harness/session/retry"] as const;

type Exempt = (typeof SENDING_IS_CONFIRM)[number];

/** The risk of a method as the contract declares it. */
export type RiskOf<M extends MethodName> = M extends keyof MethodKinds
  ? MethodKinds[M] extends { risk: infer R }
    ? R
    : "plain"
  : "plain";

/** Whether the client asks before it sends a command: anything that spends tokens or loses work, but the exempt. */
export type NeedsConfirm<M extends MethodName> = M extends Exempt
  ? false
  : RiskOf<M> extends "spends" | "destructive"
    ? true
    : false;

/** The kind and risk of one method in `kinds`. */
function entryOf(kinds: MethodKinds, method: MethodName): { readonly kind: string; readonly risk?: string } {
  return (kinds as Readonly<Record<string, { readonly kind: string; readonly risk?: string }>>)[method] ?? {
    kind: "query",
  };
}

/** The runtime twin of {@link NeedsConfirm}, over the API's method kinds. */
export function needsConfirm(kinds: MethodKinds, method: MethodName): boolean {
  if ((SENDING_IS_CONFIRM as readonly string[]).includes(method)) {
    return false;
  }
  const { risk } = entryOf(kinds, method);
  return risk === "spends" || risk === "destructive";
}

/** Whether yes on a command's confirm loses work. */
export function isDestructive(kinds: MethodKinds, method: MethodName): boolean {
  return entryOf(kinds, method).risk === "destructive";
}
