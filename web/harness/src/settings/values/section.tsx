import type { SettingsSection } from "../section";
import { GroupCard } from "./components/group-card";

/** The cards of the host's groups `ids`, each at `values/<id>`, under a heading of the app's. */
export function groupsSection(ids: readonly string[], useHeading: SettingsSection["useHeading"]): SettingsSection {
  return { useHeading, parts: ids.map((id) => ({ path: `values/${id}`, Card: () => <GroupCard id={id} /> })) };
}
