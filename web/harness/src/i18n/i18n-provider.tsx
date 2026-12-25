import { useCallback, useLayoutEffect, useMemo, type ReactNode } from "react";
import { I18nContext, type I18nContextValue } from "./i18n-context";
import { format, languages, type Language, type Messages } from "./messages";

/** The first language of the device the app has texts in; English when it has none of them. */
function deviceLanguage(): Language {
  const wanted = navigator.languages.map((tag) => tag.split("-")[0]);
  return languages.find((language) => language === wanted.find((tag) => languages.some((known) => known === tag))) ?? "en";
}

/** The app's texts in the device's language, also named on `<html lang>`; `catalogs` are the app's message tables. */
export function I18nProvider({
  catalogs,
  children,
}: {
  readonly catalogs: Readonly<Record<Language, Messages>>;
  readonly children: ReactNode;
}) {
  const language = deviceLanguage();

  useLayoutEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t = useCallback<I18nContextValue["t"]>(
    (key, ...vars) => format(catalogs[language][key], vars[0]),
    [catalogs, language],
  );

  const value = useMemo(() => ({ language, t }), [language, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}