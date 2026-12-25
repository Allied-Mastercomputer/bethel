import { Button } from "@allied/ui/button";
import { EmptyState } from "@allied/ui/empty-state";
import { Entity, EntityList } from "@allied/ui/entity";
import { ErrorCard } from "@allied/ui/error-card";
import { Input } from "@allied/ui/input";
import { Page, PageHeader } from "@allied/ui/page";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@allied/ui/select";
import { Skeleton } from "@allied/ui/skeleton";
import { PlusIcon } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { useApiErrorMessage } from "../../api/api-error";
import { PageCrumbs } from "../../frame/page-crumbs";
import { useWorkspaceCrumb } from "../../frame/use-workspace-crumb";
import { useHarness } from "../../harness/harness-context";
import { useI18n } from "../../i18n/i18n-context";
import { formatAgo, formatCost } from "../../lib/format";
import type { SessionRow } from "../../wire";
import { SessionDot } from "../components/session-dot";
import { SessionMenu } from "../components/session-menu";
import { newSessionPath } from "../model/new-session";
import { inOrder } from "../model/session-rows";
import { useSessions } from "../queries";
import { useSessionsLabel } from "../use-sessions-label";

/** The choice that means every workspace. */
const EVERY = "*";

/** The conversations of this machine, found by their words and by the workspace they are about. */
export function SessionsPage() {
  const { t, language } = useI18n();
  const workspaceCrumb = useWorkspaceCrumb();
  const message = useApiErrorMessage();
  const { sessionWords, useWorkspaces } = useHarness();
  const workspaces = useWorkspaces();
  const title = useSessionsLabel();
  const [search, setSearch] = useSearchParams();
  const query = search.get("q") ?? "";
  const workspace = search.get("workspace");
  const sessions = useSessions({
    ...(query === "" ? {} : { query }),
    ...(workspace === null ? {} : { workspace }),
  });
  const rows = inOrder(sessions.data?.pages.flatMap((page) => page.items) ?? []);
  const set = (name: string, value: string | null) => {
    setSearch(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === null || value === "") {
          next.delete(name);
        } else {
          next.set(name, value);
        }
        return next;
      },
      { replace: true },
    );
  };
  const facts = (row: SessionRow) =>
    [
      workspaces.find(({ id }) => id === row.workspace)?.name ?? row.workspace,
      row.waiting && t(`sessions.waiting.${row.waiting}`),
      formatAgo(row.updated, language),
      row.usage.cost_micros && formatCost(row.usage.cost_micros, language),
    ]
      .filter((fact) => typeof fact === "string")
      .join(t("list.separator"));

  return (
    <Page width="narrow">
      <PageCrumbs crumbs={[...workspaceCrumb, { label: title }]} />
      <PageHeader title={title} description={t("sessions.description")}>
        <Button asChild>
          <Link to={newSessionPath(workspace)}>
            <PlusIcon aria-hidden />
            {t(sessionWords?.start ?? "sessions.new")}
          </Link>
        </Button>
      </PageHeader>
      <div className="flex flex-wrap gap-row-gap">
        <Input
          type="search"
          aria-label={t("sessions.search")}
          placeholder={t("sessions.search")}
          value={query}
          className="min-w-field-narrow flex-1"
          onChange={(event) => {
            set("q", event.target.value);
          }}
        />
        {workspaces.length > 1 && (
          <Select
            value={workspace ?? EVERY}
            onValueChange={(picked) => {
              set("workspace", picked === EVERY ? null : picked);
            }}
          >
            <SelectTrigger aria-label={t("sessions.workspace")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={EVERY}>{t("sessions.everyWorkspace")}</SelectItem>
              {workspaces.map(({ id, name }) => (
                <SelectItem key={id} value={id}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
      {sessions.isPending && <Skeleton className="h-placeholder-height" />}
      {sessions.isError && <ErrorCard title={message(sessions.error)} />}
      {sessions.isSuccess && rows.length === 0 && (
        <EmptyState title={t("sessions.empty")} hint={t("sessions.empty.hint")} />
      )}
      {rows.length > 0 && (
        <EntityList>
          {rows.map((row) => (
            <Entity
              key={row.info.id}
              title={
                <Link to={`/sessions/${row.info.id}`} className="hover:underline">
                  {row.info.title.trim() || t("sessions.untitled")}
                </Link>
              }
              description={facts(row)}
              trailing={
                <>
                  <SessionDot row={row} />
                  <SessionMenu row={row} />
                </>
              }
            />
          ))}
        </EntityList>
      )}
      {sessions.hasNextPage && (
        <Button
          variant="secondary"
          className="self-center"
          disabled={sessions.isFetchingNextPage}
          onClick={() => {
            void sessions.fetchNextPage();
          }}
        >
          {t("list.more")}
        </Button>
      )}
    </Page>
  );
}