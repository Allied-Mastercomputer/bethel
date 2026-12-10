import { createContext, useContext } from "react";

/** What the parts of a transcript know about their session: its book, when it has one. */
export interface TranscriptContextValue {
  readonly book: string | null;
}

export const TranscriptContext = createContext<TranscriptContextValue>({ book: null });

/** The transcript's session facts. */
export function useTranscriptContext(): TranscriptContextValue {
  return useContext(TranscriptContext);
}
