import { Badge } from "@allied/ui/badge";
import { Button } from "@allied/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@allied/ui/web/dropdown-menu";
import { IconButton } from "@allied/ui/icon-button";
import { ProjectRow as Row } from "@allied/ui/web/project-row";
import { FolderIcon, FolderXIcon, MoreHorizontalIcon } from "lucide-react";
import { useNavigate } from "react-router";
import type { ProjectSummary } from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";
import { formatAgo } from "../lib/format";
import type { ProjectRow } from "../wire";

/** What the reader may ask of a project from its row. */
export interface ProjectActions {
  readonly onPin: (project: ProjectRow) => void;
  readonly onArchive: (project: ProjectRow) => void;
  readonly onForget: (project: ProjectRow) => void;
  /** Points a missing project at its new folder. */
  readonly onLocate: (project: ProjectRow) => void;
}

/** One project of the list: what the host knows of it, with what the app adds (`summary`). */
export function ProjectItem({
  project,
  summary,
  actions,
}: {
  readonly project: ProjectRow;
  readonly summary: ProjectSummary | undefined;
  readonly actions: ProjectActions;
}) {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const { missing, skipped, trusted } = project;
  const Mark = missing ? FolderXIcon : FolderIcon;
  const to = missing ? undefined : summary?.to;
  const status = missing
    ? t("projects.missing")
    : (project.problem ?? (skipped > 0 ? t("projects.skipped", { count: skipped }) : summary?.status));
  return (
    <Row
      name={project.name}
      path={project.path}
      mark={<Mark aria-hidden className="size-icon text-text-secondary" />}
      dimmed={missing}
      facts={missing ? [] : (summary?.facts ?? [])}
      status={status}
      meta={formatAgo(project.opened, language)}
      onOpen={to === undefined ? undefined : () => void navigate(to)}
      badges={
        !missing &&
        !trusted &&
        skipped > 0 && (
          <Badge variant="warning" size="sm">
            {t("projects.notTrusted")}
          </Badge>
        )
      }
      actions={
        <>
          {missing && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                actions.onLocate(project);
              }}
            >
              {t("projects.locate")}
            </Button>
          )}
          {!missing && !trusted && skipped > 0 && (
            <Button variant="secondary" size="sm" onClick={() => void navigate(`/projects/${project.id}/trust`)}>
              {t("projects.review")}
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconButton label={t("projects.more", { name: project.name })} size="icon-sm">
                <MoreHorizontalIcon aria-hidden />
              </IconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {!missing && (
                <>
                  <DropdownMenuItem
                    onSelect={() => {
                      actions.onPin(project);
                    }}
                  >
                    {t(project.pinned ? "projects.unpin" : "projects.pin")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void navigate(`/projects/${project.id}/trust`)}>
                    {t("projects.trust")}
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuItem
                onSelect={() => {
                  actions.onArchive(project);
                }}
              >
                {t(project.archived ? "projects.unarchive" : "projects.archive")}
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => {
                  actions.onForget(project);
                }}
              >
                {t("projects.forget")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      }
    />
  );
}