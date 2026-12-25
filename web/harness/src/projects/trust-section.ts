import type { LazySettingsSection } from "../settings/section";

/** Whether the open project is trusted, as a card of the settings page, for an app whose workspaces are its projects. */
export const trustSection: LazySettingsSection = {
  paths: ["trust"],
  load: async () => (await import("./components/trust-card")).section,
};
