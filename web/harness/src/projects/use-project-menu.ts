import { useNavigate } from "react-router";
import type { WorkspaceMenuInfo } from "../harness/harness-context";
import { useHarness } from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";
import { formatAgo } from "../lib/format";
import type { ProjectRow } from "../wire";
import { groupProjects } from "./model/project-groups";
import { useProjects } from "./queries";

/** The list the sidebar's switch opens, for an app whose workspaces are its projects; `current` is the open one's id. */
export function useProjectMenu(current: string | undefined): WorkspaceMenuInfo {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const projects = useProjects();
  const { useProjectSummary } = useHarness();
  const summaryOf = useProjectSummary?.();
  const { pinned, others } = groupProjects(projects.data ?? [], "", "recent");
  const entry = (project: ProjectRow) => ({
    id: project.id,
    title: project.name,
    detail: project.path,
    meta: formatAgo(project.opened, language),
    current: project.id === current,
    onSelect: () => void navigate(summaryOf?.(project)?.to ?? "/projects"),
  });
  return {
    searchPlaceholder: t("projects.find"),
    emptyLabel: t("projects.noMatch"),
    groups: [
      { label: t("projects.pinned"), entries: pinned.map(entry) },
      { label: t("projects.order.recent"), entries: others.map(entry) },
    ],
    actions: [{ label: t("projects.all"), onSelect: () => void navigate("/projects") }],
  };
}
