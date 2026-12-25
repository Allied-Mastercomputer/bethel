import type { LazySettingsSection } from "../settings/section";
import { groupPaths } from "../settings/values/routes";

/**
 * The model settings as a section of the settings page, for `settingsRoutes`, with the host's groups `more` after them
 * (which model does which work).
 */
export const modelsSection = (more: readonly string[] = []): LazySettingsSection => ({
  paths: ["models/layers", "models/runners", "models/profiles", ...groupPaths(more)],
  load: async () => {
    const [{ section }, { groupParts }] = await Promise.all([import("./section"), import("../settings/values/section")]);
    return { ...section, parts: [...section.parts, ...groupParts(more)] };
  },
});
