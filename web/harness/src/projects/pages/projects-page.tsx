import { Button } from "@allied/ui/button";
import { EmptyState } from "@allied/ui/empty-state";
import { ErrorText } from "@allied/ui/error-text";
import { Input } from "@allied/ui/input";
import { Page, PageHeader } from "@allied/ui/web/page";
import { ProjectList } from "@allied/ui/web/project-row";
import { SectionHeader } from "@allied/ui/section-header";
import { Segmented } from "@allied/ui/segmented";
import { Skeleton } from "@allied/ui/skeleton";
import { useContext, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useApiErrorMessage } from "../../api/api-error";
import { ConfirmContext } from "../../confirm/confirm-context";
import { PageCrumbs } from "../../frame/page-crumbs";
import { useHarness, type ProjectSummary } from "../../harness/harness-context";
import { useI18n } from "../../i18n/i18n-context";
import type { ProjectRow } from "../../wire";
import { groupProjects, type ProjectOrder } from "../model/project-groups";
import { OpenDialog } from "../open-dialog";
import { ProjectItem, type ProjectActions } from "../project-item";
import { useProjectCommands, useProjects } from "../queries";

const noSummary = () => (): ProjectSummary | undefined => undefined;

/** Every project of this machine: find one, open a folder, and keep the list in order. */
export function ProjectsPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const message = useApiErrorMessage();
  const ask = useContext(ConfirmContext);
  const { newProjectPath, useProjectSummary = noSummary } = useHarness();
  const summaryOf = useProjectSummary();
  const projects = useProjects();
  const { pin, archive, forget, forgetMissing } = useProjectCommands();
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<ProjectOrder>("recent");
  /** The open dialog: for any folder, or for the new place of one project. */
  const [opening, setOpening] = useState<"any" | ProjectRow | null>(
    useSearchParams()[0].has("open") ? "any" : null,
  );
  const groups = groupProjects(projects.data ?? [], query, order);
  const failure = [pin, archive, forget, forgetMissing].find((command) => command.isError)?.error;

  const actions: ProjectActions = {
    onPin: ({ id, pinned }) => {
      pin.run({ project: id, pinned: !pinned }).catch(() => undefined);
    },
    onArchive: ({ id, archived }) => {
      archive.run({ project: id, archived: !archived }).catch(() => undefined);
    },
    onLocate: setOpening,
    onForget: ({ id, name }) => {
      void ask?.({
        title: t("projects.forget.title", { name }),
        description: t("projects.forget.description"),
        action: t("projects.forget"),
        destructive: true,
      }).then((yes) => (yes ? forget.run({ project: id }) : undefined))
        .catch(() => undefined);
    },
  };
  const section = (title: string, rows: readonly ProjectRow[], action?: ReactNode) =>
    rows.length > 0 && (
      <section className="flex flex-col gap-row-gap">
        <SectionHeader title={title}>{action}</SectionHeader>
        <ProjectList label={title}>
          {rows.map((project) => (
            <ProjectItem key={project.id} project={project} summary={summaryOf(project)} actions={actions} />
          ))}
        </ProjectList>
      </section>
    );

  return (
    <Page width="chat">
      <PageCrumbs crumbs={[{ label: t("projects.title") }]} />
      <PageHeader title={t("projects.title")} description={t("projects.description")}>
        <div className="flex flex-wrap gap-row-gap pt-inset">
          {newProjectPath !== undefined && (
            <Button onClick={() => void navigate(newProjectPath)}>{t("projects.new")}</Button>
          )}
          <Button
            variant="secondary"
            onClick={() => {
              setOpening("any");
            }}
          >
            {t("projects.open")}
          </Button>
        </div>
      </PageHeader>
      <div className="flex flex-wrap items-center gap-row-gap">
        <Input
          type="search"
          aria-label={t("projects.find")}
          placeholder={t("projects.find")}
          value={query}
          className="min-w-field-narrow flex-1"
          onChange={(event) => {
            setQuery(event.target.value);
          }}
        />
        <Segmented
          label={t("projects.order")}
          value={order}
          onValueChange={setOrder}
          options={[
            { value: "recent", label: t("projects.order.recent") },
            { value: "name", label: t("projects.order.name") },
          ]}
        />
      </div>
      {failure != null && <ErrorText>{message(failure)}</ErrorText>}
      {projects.isPending && <Skeleton className="h-placeholder-height" />}
      {projects.isError && <ErrorText>{message(projects.error)}</ErrorText>}
      {section(t("projects.pinned"), groups.pinned)}
      {section(t(groups.pinned.length > 0 ? "projects.others" : "projects.all"), groups.others)}
      {section(
        t("projects.missing.title"),
        groups.missing,
        <Button
          variant="ghost"
          size="sm"
          disabled={forgetMissing.isPending}
          onClick={() => {
            forgetMissing.run({}).catch(() => undefined);
          }}
        >
          {t("projects.forgetMissing")}
        </Button>,
      )}
      {section(t("projects.archived"), groups.archived)}
      {projects.isSuccess && Object.values(groups).every((rows) => rows.length === 0) && (
        <EmptyState
          title={t(query === "" ? "projects.empty" : "projects.noMatch")}
          hint={t(query === "" ? "projects.empty.description" : "projects.noMatch.description")}
        />
      )}
      {projects.hasNextPage && (
        <Button variant="outline" disabled={projects.isFetchingNextPage} onClick={() => void projects.fetchNextPage()}>
          {t("list.more")}
        </Button>
      )}
      {opening !== null && (
        <OpenDialog
          locate={opening === "any" ? undefined : opening}
          onOpened={(project) => {
            setOpening(null);
            const to = summaryOf(project)?.to;
            if (to !== undefined) {
              void navigate(to);
            }
          }}
          onClose={() => {
            setOpening(null);
          }}
        />
      )}
    </Page>
  );
}