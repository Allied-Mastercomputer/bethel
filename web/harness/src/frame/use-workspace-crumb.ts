import { useHarness, type WorkspaceSwitchInfo } from "../harness/harness-context";
import type { PageCrumb } from "./page-crumbs";

const noSwitch = (): WorkspaceSwitchInfo | null => null;

/** The open workspace as the first breadcrumb of a harness page; none before one is open. */
export function useWorkspaceCrumb(): readonly PageCrumb[] {
  const { useWorkspaceSwitch = noSwitch } = useHarness();
  const workspace = useWorkspaceSwitch();
  return workspace === null ? [] : [{ label: workspace.title }];
}
