import type { ComponentType } from "react";

/** One card of the settings, and its address under `/settings`. */
export interface SettingsPart {
  readonly path: string;
  readonly Card: ComponentType;
}

/** A group of cards on the settings page, under a heading of its own. */
export interface SettingsSection {
  readonly useHeading: () => { readonly title: string; readonly description: string };
  readonly parts: readonly SettingsPart[];
}

/** A section as the routes know it: its addresses now, its cards when the page opens. */
export interface LazySettingsSection {
  readonly paths: readonly string[];
  readonly load: () => Promise<SettingsSection>;
}
