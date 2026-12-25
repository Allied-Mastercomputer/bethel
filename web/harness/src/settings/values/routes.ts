import type { LazySettingsSection, SettingsSection } from "../section";

/** The addresses of the host's groups `ids` on the settings page. */
export const groupPaths = (ids: readonly string[]): readonly string[] => ids.map((id) => `values/${id}`);

/** The host's groups `ids` as a section of the settings page, for `settingsRoutes`. */
export const valuesSection = (
  ids: readonly string[],
  useHeading: SettingsSection["useHeading"],
): LazySettingsSection => ({
  paths: groupPaths(ids),
  load: async () => (await import("./section")).groupsSection(ids, useHeading),
});
