import type { Part } from "../../model/fold";

/** What the reader can do inside a transcript; the page sends each as a command. */
export interface TranscriptActions {
  readonly retry: () => void;
  readonly revert: (before: number) => void;
  readonly editResend: (before: number, prompt: string) => void;
  readonly copy: (text: string) => void;
  /** Opens the file change at a session place in the side panel. */
  readonly openDiff?: ((seq: number) => void) | undefined;
  /** Brings a waiting approval or question (by its key) back to the composer seat. */
  readonly openPending?: ((key: string) => void) | undefined;
}

/** The props of the view of one kind of part. `live` is true while the part may still grow. */
export interface PartProps<K extends Part["kind"]> {
  readonly part: Extract<Part, { kind: K }>;
  readonly live: boolean;
  readonly actions: TranscriptActions;
}
