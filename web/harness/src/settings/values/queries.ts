import { useQuery } from "@tanstack/react-query";
import { useApi } from "../../api/api-context";
import { keys } from "../../api/keys";
import { useCommand } from "../../api/use-command";

/** The settings the host lets a person change, in its groups: a workspace's, or the harness's own without one. */
export function useSettings(workspace: string | undefined) {
  const { client } = useApi();
  return useQuery({
    queryKey: keys.settings.view(workspace),
    queryFn: () => client.harness.settings.get(workspace === undefined ? {} : { workspace }),
  });
}

/** Changes settings in one layer; the models may move with them. */
export function useSetSettings() {
  return useCommand("harness/settings/set", {
    invalidates: () => [keys.settings.all(), keys.model.all()],
    showsFailure: true,
  });
}
