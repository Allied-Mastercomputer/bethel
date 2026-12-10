import { createContext, useContext } from "react";
import type { Language, MessageKey, MessageVars } from "./messages";

/** The current language, its translate function and the way to switch. */
export interface I18nContextValue {
  readonly language: Language;
  readonly setLanguage: (language: Language) => void;
  readonly t: <K extends MessageKey>(key: K, ...vars: MessageVars<K>) => string;
}

export const I18nContext = createContext<I18nContextValue | null>(null);

/** The app's text in the reader's language; only inside an `I18nProvider`. */
export function useI18n(): I18nContextValue {
  const value = useContext(I18nContext);
  if (!value) {
    throw new Error("useI18n needs an I18nProvider above it.");
  }
  return value;
}
