import type { LazySettingsSection } from "../settings/section";

/**
 * The model settings as a section of the settings page, for `settingsRoutes`; the cards of `more` (which model does
 * which work, where the host says it) follow under the same heading.
 */
export const modelsSection = (more?: LazySettingsSection): LazySettingsSection => ({
  paths: ["models/layers", "models/runners", "models/profiles", ...(more?.paths ?? [])],
  load: async () => {
    const [{ section }, added] = await Promise.all([import("./section"), more?.load()]);
    return { ...section, parts: [...section.parts, ...(added?.parts ?? [])] };
  },
});
