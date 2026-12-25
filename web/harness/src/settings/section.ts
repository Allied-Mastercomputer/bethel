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

/** One section made of several: all their cards, under `useHeading` or else the heading of the first. */
export const joinSections = (
  sections: readonly [LazySettingsSection, ...LazySettingsSection[]],
  useHeading?: SettingsSection["useHeading"],
): LazySettingsSection => ({
  paths: sections.flatMap(({ paths }) => paths),
  load: async () => {
    const [first, ...others] = await Promise.all([sections[0].load(), ...sections.slice(1).map(({ load }) => load())]);
    return {
      useHeading: useHeading ?? first.useHeading,
      parts: [first, ...others].flatMap(({ parts }) => parts),
    };
  },
});
