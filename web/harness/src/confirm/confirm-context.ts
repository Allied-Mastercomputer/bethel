import { createContext, useContext } from "react";

/** What a confirm dialog asks: its title, what answering yes does, the yes button, and whether yes loses work. */
export interface ConfirmRequest {
  readonly title: string;
  readonly description: string;
  readonly action: string;
  readonly destructive: boolean;
}

/** Opens the confirm dialog; resolves true when the reader answers yes, false on no or dismiss. */
export type Ask = (request: ConfirmRequest) => Promise<boolean>;

export const ConfirmContext = createContext<Ask | null>(null);

/** The app's confirm dialog. */
export function useConfirm(): Ask {
  const ask = useContext(ConfirmContext);
  if (ask === null) {
    throw new Error("useConfirm needs a ConfirmProvider above it.");
  }
  return ask;
}
