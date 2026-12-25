import type { LazySettingsSection, SettingsSection } from "../section";

/**
 * The host's groups `ids` as a section of the settings page, for `settingsRoutes`. Only an app whose API has
 * `harness/settings` may import it: its calls are typed by the app's own methods.
 */
export const valuesSection = (
  ids: readonly string[],
  useHeading: SettingsSection["useHeading"],
): LazySettingsSection => ({
  paths: ids.map((id) => `values/${id}`),
  load: async () => (await import("./section")).groupsSection(ids, useHeading),
});
