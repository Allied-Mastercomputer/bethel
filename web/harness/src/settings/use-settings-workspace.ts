import { useSearchParams } from "react-router";
import { useHarness } from "../harness/harness-context";

const none = () => null;

/** The workspace whose settings show: the one the address names, else the open one; the harness's own without either. */
export function useSettingsWorkspace(): string | undefined {
  const [search] = useSearchParams();
  const { useWorkspaceSwitch = none } = useHarness();
  const open = useWorkspaceSwitch()?.id;
  return search.get("workspace") ?? open;
}
