import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** The header's place for the open page's actions; null until the header is drawn. */
export const ActionSlotContext = createContext<HTMLElement | null>(null);

/** What the open page offers at the end of the frame's header; nothing outside the app frame. */
export function PageActions({ children }: { readonly children: ReactNode }) {
  const slot = useContext(ActionSlotContext);
  return slot === null ? null : createPortal(children, slot);
}
