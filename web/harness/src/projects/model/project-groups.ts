import type { ProjectRow } from "../../wire";

/** How the list of projects is ordered: the last opened first, or by name. */
export type ProjectOrder = "recent" | "name";

/** The projects as the list shows them, each in one part only. */
export interface ProjectGroups {
  readonly pinned: readonly ProjectRow[];
  readonly others: readonly ProjectRow[];
  /** Their folder is gone, or holds another project. */
  readonly missing: readonly ProjectRow[];
  readonly archived: readonly ProjectRow[];
}

const compare: Readonly<Record<ProjectOrder, (a: ProjectRow, b: ProjectRow) => number>> = {
  recent: (a, b) => Date.parse(b.opened) - Date.parse(a.opened),
  name: (a, b) => a.name.localeCompare(b.name),
};

/** The projects whose name or folder holds `query`, in `order`, by what can be done with them. */
export function groupProjects(projects: readonly ProjectRow[], query: string, order: ProjectOrder): ProjectGroups {
  const wanted = query.trim().toLowerCase();
  const found = projects
    .filter(({ name, path }) => `${name} ${path}`.toLowerCase().includes(wanted))
    .sort(compare[order]);
  const live = found.filter((project) => !project.archived && !project.missing);
  return {
    pinned: live.filter((project) => project.pinned),
    others: live.filter((project) => !project.pinned),
    missing: found.filter((project) => project.missing && !project.archived),
    archived: found.filter((project) => project.archived),
  };
}
