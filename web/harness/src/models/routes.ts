import type { LazySettingsSection } from "../settings/section";

/** The model settings as a section of the settings page, for `settingsRoutes`. */
export const modelsSection: LazySettingsSection = {
  paths: ["models/layers", "models/runners", "models/profiles"],
  load: async () => (await import("./section")).section,
};
