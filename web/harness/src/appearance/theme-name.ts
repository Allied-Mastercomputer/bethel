import { useHarness } from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";
import { sharedThemes, type SharedTheme } from "./settings";

const isShared = (theme: string): theme is SharedTheme => (sharedThemes as readonly string[]).includes(theme);

const asWritten = () => (theme: string) => theme;

/** The name of a theme for people: the shared ones by the harness, an app's own by its `useThemeName`. */
export function useThemeName(): (theme: string) => string {
  const { t } = useI18n();
  const { useThemeName: useOwnName = asWritten } = useHarness();
  const ownName = useOwnName();
  return (theme) => (isShared(theme) ? t(`appearance.theme.${theme}`) : ownName(theme));
}
