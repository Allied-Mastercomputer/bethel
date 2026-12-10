import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { I18nContext, type I18nContextValue } from "./i18n-context";
import { storageKey as keyOf } from "../lib/storage";
import { format, languages, type Language, type Messages } from "./messages";

function storedLanguage(storageKey: string): Language {
  const stored = window.localStorage.getItem(storageKey);
  return languages.find((language) => language === stored) ?? "en";
}

/**
 * Holds the reader's language, keeps it in local storage (`<prefix>.language`) and on `<html lang>`; `catalogs` are
 * the app's message tables, the harness's own spread in.
 */
export function I18nProvider({
  catalogs,
  children,
}: {
  readonly catalogs: Readonly<Record<Language, Messages>>;
  readonly children: ReactNode;
}) {
  const storageKey = keyOf("language");
  const [language, setLanguage] = useState(() => storedLanguage(storageKey));

  useLayoutEffect(() => {
    document.documentElement.lang = language;
    window.localStorage.setItem(storageKey, language);
  }, [language, storageKey]);

  const t = useCallback<I18nContextValue["t"]>(
    (key, ...vars) => format(catalogs[language][key], vars[0]),
    [catalogs, language],
  );

  const value = useMemo(() => ({ language, setLanguage, t }), [language, t]);

  return <I18nContext value={value}>{children}</I18nContext>;
}
