import type { LucideIcon } from "lucide-react";
import type { SettingsPageItem } from "../../harness/harness-context";
import { useSettingsWorkspace } from "../use-settings-workspace";
import { useSettings } from "./queries";

/** The host's groups in the settings' sidebar, under the names the host gives them; one it does not have is left out. */
export function useGroupPages(icons: Readonly<Record<string, LucideIcon>>): readonly SettingsPageItem[] {
  const groups = useSettings(useSettingsWorkspace()).data?.groups ?? [];
  return Object.entries(icons).flatMap(([id, icon]) => {
    const group = groups.find((candidate) => candidate.id === id);
    return group === undefined ? [] : [{ to: `/settings/values/${id}`, label: group.title, icon }];
  });
}
