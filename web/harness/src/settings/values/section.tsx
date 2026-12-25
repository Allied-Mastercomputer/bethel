import type { SettingsPart, SettingsSection } from "../section";
import { GroupCard } from "./components/group-card";

/** The cards of the host's groups `ids`, each at `values/<id>`. */
export function groupParts(ids: readonly string[]): readonly SettingsPart[] {
  return ids.map((id) => ({ path: `values/${id}`, Card: () => <GroupCard id={id} /> }));
}

/** The host's groups `ids` under a heading of the app's. */
export function groupsSection(ids: readonly string[], useHeading: SettingsSection["useHeading"]): SettingsSection {
  return { useHeading, parts: groupParts(ids) };
}
