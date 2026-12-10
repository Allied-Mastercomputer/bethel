import type { Turn } from "./fold";

/** A request of the agent that waits for the author. */
export type Pending =
  | {
      readonly kind: "approval";
      readonly key: string;
      readonly call: number;
      readonly name: string;
      readonly detail: string;
      readonly reason: string | null;
    }
  | {
      readonly kind: "question";
      readonly key: string;
      readonly id: number;
      readonly text: string;
      readonly options: readonly string[];
    };

/** The key of an approval or a question, shared by its card and its transcript row. */
export const approvalKey = (call: number) => `approval:${String(call)}`;
export const questionKey = (id: number) => `question:${String(id)}`;

/**
 * The requests still open, in the order the agent made them; the first owns the composer seat and the others wait.
 * A request leaves the queue when the session's event answers it.
 */
export function pendingRequests(turns: readonly Turn[]): readonly Pending[] {
  const open: Pending[] = [];
  for (const turn of turns) {
    for (const part of turn.parts) {
      if (part.kind === "approval" && part.allowed === null) {
        open.push({
          kind: "approval",
          key: approvalKey(part.call),
          call: part.call,
          name: part.name,
          detail: part.detail,
          reason: part.reason,
        });
      } else if (part.kind === "question" && part.answer === null) {
        open.push({
          kind: "question",
          key: questionKey(part.id),
          id: part.id,
          text: part.text,
          options: part.options,
        });
      }
    }
  }
  return open;
}
