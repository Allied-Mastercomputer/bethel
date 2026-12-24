import { describe, expect, it } from "vitest";
import type { ProjectRow } from "../../wire";
import { groupProjects } from "./project-groups";

const project = (name: string, opened: string, more: Partial<ProjectRow> = {}): ProjectRow => ({
  id: name,
  name,
  path: `/work/${name}`,
  opened,
  pinned: false,
  archived: false,
  missing: false,
  trusted: true,
  skipped: 0,
  problem: null,
  ...more,
});

const projects = [
  project("birch", "2026-12-01T00:00:00Z"),
  project("ash", "2026-11-01T00:00:00Z"),
  project("cedar", "2026-12-02T00:00:00Z", { pinned: true }),
  project("elm", "2026-10-01T00:00:00Z", { missing: true, pinned: true }),
  project("fir", "2026-10-02T00:00:00Z", { archived: true, missing: true }),
];
const names = (rows: readonly ProjectRow[]) => rows.map(({ name }) => name);

describe("groupProjects", () => {
  it("puts each project in one part, the last opened first", () => {
    const groups = groupProjects(projects, "", "recent");
    expect(names(groups.pinned)).toEqual(["cedar"]);
    expect(names(groups.others)).toEqual(["birch", "ash"]);
    expect(names(groups.missing)).toEqual(["elm"]);
    expect(names(groups.archived)).toEqual(["fir"]);
  });

  it("orders by name and finds by a part of the name or the folder", () => {
    expect(names(groupProjects(projects, "", "name").others)).toEqual(["ash", "birch"]);
    expect(names(groupProjects(projects, " WORK/bi", "recent").others)).toEqual(["birch"]);
    expect(names(groupProjects(projects, "oak", "recent").others)).toEqual([]);
  });
});
