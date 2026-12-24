import type { SessionRow } from "../../wire";
import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useApiErrorMessage } from "../../api/api-error";
import { PageCrumbs } from "../../frame/page-crumbs";
import { useHarness } from "../../harness/harness-context";
import { useI18n } from "../../i18n/i18n-context";
import { Button } from "@allied/ui/button";
import { Page, PageHeader } from "@allied/ui/page";
import { Skeleton } from "@allied/ui/skeleton";
import { EVERY_BOOK, SessionFilters } from "../components/session-filters";
import { SessionGroups } from "../components/session-groups";
import { TitleDialog } from "../components/title-dialog";
import { groupSessions } from "../model/groups";
import {
  useDeleteSession,
  useForkSession,
  useOpenSession,
  usePinSession,
  useRenameSession,
  useSessions,
  type SessionFilter,
} from "../queries";

/** Which title dialog is open, and for what. */
type Asking =
  | { readonly kind: "rename"; readonly row: SessionRow }
  | { readonly kind: "fork"; readonly row: SessionRow };

/** The agent sessions, the home page: search, groups by workspace, and each session's actions. */
export function SessionsPage() {
  const { t } = useI18n();
  const message = useApiErrorMessage();
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const query = search.get("q") ?? "";
  const book = search.get("book") ?? EVERY_BOOK;
  const filter: SessionFilter = {
    ...(query === "" ? {} : { query }),
    ...(book === EVERY_BOOK ? {} : { workspace: book }),
  };
  const sessions = useSessions(filter);
  const bookList = useHarness().useWorkspaces();
  const open = useOpenSession();
  const rename = useRenameSession();
  const pin = usePinSession();
  const fork = useForkSession();
  const remove = useDeleteSession();
  const [asking, setAsking] = useState<Asking | null>(null);
  const opening = search.get("new") !== null;

  const setParam = (name: string, value: string, empty: string) => {
    setSearch(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === empty) {
          next.delete(name);
        } else {
          next.set(name, value);
        }
        return next;
      },
      { replace: true },
    );
  };
  const close = () => {
    setAsking(null);
  };
  const closeNew = () => {
    setParam("new", "", "");
  };
  const rows = sessions.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <Page width="chat">
      <PageCrumbs crumbs={[{ label: t("sessions.title") }]} />
      <PageHeader title={t("sessions.title")} description={t("sessions.description")}>
        <div className="pt-inset">
          <Button
            onClick={() => {
              setParam("new", "1", "");
            }}
          >
            <PlusIcon aria-hidden />
            {t("sessions.new")}
          </Button>
        </div>
      </PageHeader>
      <SessionFilters
        query={query}
        book={book}
        books={bookList}
        onQuery={(value) => {
          setParam("q", value, "");
        }}
        onBook={(value) => {
          setParam("book", value, EVERY_BOOK);
        }}
      />
      {sessions.isPending && <Skeleton className="h-placeholder-height" />}
      {sessions.isError && (
        <p role="alert" className="text-body text-status-danger-fg">
          {message(sessions.error)}
        </p>
      )}
      {sessions.isSuccess && (
        <SessionGroups
          groups={groupSessions(rows)}
          books={bookList}
          actions={{
            onRename: (row) => {
              setAsking({ kind: "rename", row });
            },
            onPin: (row) => {
              void pin.run({ session: row.info.id, pinned: !row.pinned });
            },
            onFork: (row) => {
              setAsking({ kind: "fork", row });
            },
            onDelete: (row) => {
              void remove.run({ session: row.info.id });
            },
          }}
        />
      )}
      {sessions.hasNextPage && (
        <Button
          variant="outline"
          disabled={sessions.isFetchingNextPage}
          onClick={() => {
            void sessions.fetchNextPage();
          }}
        >
          {t("list.more")}
        </Button>
      )}
      {opening && (
        <TitleDialog
          heading={t("sessions.new.title")}
          description={t("sessions.new.description")}
          action={t("sessions.new.action")}
          initial=""
          onClose={closeNew}
          onSubmit={(title) => {
            closeNew();
            void open
              .run({ title, ...(book === EVERY_BOOK ? {} : { workspace: book }) })
              .then((row) => row && navigate(`/sessions/${row.info.id}`));
          }}
        />
      )}
      {asking?.kind === "rename" && (
        <TitleDialog
          heading={t("sessions.rename.title")}
          description={t("sessions.rename.description")}
          action={t("sessions.rename.action")}
          initial={asking.row.info.title}
          onClose={close}
          onSubmit={(title) => {
            close();
            void rename.run({ session: asking.row.info.id, title });
          }}
        />
      )}
      {asking?.kind === "fork" && (
        <TitleDialog
          heading={t("sessions.fork.title")}
          description={t("sessions.fork.description")}
          action={t("sessions.fork.action")}
          initial={t("sessions.fork.initial", { title: asking.row.info.title })}
          onClose={close}
          onSubmit={(title) => {
            close();
            void fork
              .run({ session: asking.row.info.id, title })
              .then((row) => row && navigate(`/sessions/${row.info.id}`));
          }}
        />
      )}
    </Page>
  );
}
