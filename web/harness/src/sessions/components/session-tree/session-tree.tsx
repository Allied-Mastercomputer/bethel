import type { SessionRow } from "../../../wire";
import { useState } from "react";
import { useMatch, useNavigate } from "react-router";
import { useHarness } from "../../../harness/harness-context";
import { useI18n } from "../../../i18n/i18n-context";
import {
  useDeleteSession,
  useForkSession,
  useMarkSession,
  usePinSession,
  useRenameSession,
  useSessions,
} from "../../queries";
import { TitleDialog } from "../title-dialog";
import type { RowMenuContext, SessionRowMenuItem } from "./row-menu-items";
import { TreeGroup } from "./tree-group";
import { treeGroups } from "./watermark";

type Asking =
  | { readonly kind: "rename"; readonly row: SessionRow }
  | { readonly kind: "fork"; readonly row: SessionRow };

/**
 * The sidebar's session browser: each book with its sessions, then the library chats; each group with New session,
 * the watermark and "Show more"; each row with its status and the menu `menu` lists.
 */
export function SessionTree({
  menu,
  onNavigate,
}: {
  readonly menu: readonly SessionRowMenuItem[];
  /** Runs after a link is followed (the drawer closes). */
  readonly onNavigate?: (() => void) | undefined;
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const sessions = useSessions({});
  const books = useHarness().useWorkspaces();
  const open = useMatch("/sessions/:id")?.params.id ?? null;
  const rename = useRenameSession();
  const pin = usePinSession();
  const fork = useForkSession();
  const mark = useMarkSession();
  const remove = useDeleteSession();
  const [asking, setAsking] = useState<Asking | null>(null);
  const rows = sessions.data?.pages.flatMap((page) => page.items) ?? [];
  const groups = treeGroups(rows, books);
  const go = (to: string) => {
    onNavigate?.();
    void navigate(to);
  };
  const context: RowMenuContext = {
    rename: (row) => {
      setAsking({ kind: "rename", row });
    },
    fork: (row) => {
      setAsking({ kind: "fork", row });
    },
    pin: (row) => void pin.run({ session: row.info.id, pinned: !row.pinned }),
    mark: (row, unread) => void mark.run({ session: row.info.id, unread }),
    remove: (row) => void remove.run({ session: row.info.id }),
    navigate: go,
  };
  const close = () => {
    setAsking(null);
  };
  const library = groups.filter((group) => group.kind === "library");
  const bookGroups = groups.filter((group) => group.kind === "book");

  return (
    <nav aria-label={t("tree.label")} className="flex flex-col gap-section-gap">
      <div className="flex flex-col gap-inline-gap">
        <h2 className="px-inset-tight text-caption font-medium text-text-tertiary">{t("tree.books")}</h2>
        {bookGroups.map((group) => (
          <TreeGroup
            key={group.key}
            groupKey={group.key}
            name={group.name}
            rows={group.rows}
            open={open}
            menu={menu}
            context={context}
            onNavigate={onNavigate}
            onNew={() => {
              go(`/sessions/new?workspace=${encodeURIComponent(group.key)}`);
            }}
          />
        ))}
      </div>
      {library.map((group) => (
        <TreeGroup
          key="library"
          groupKey=""
          name={t("tree.library")}
          rows={group.rows}
          open={open}
          menu={menu}
          context={context}
          onNavigate={onNavigate}
          onNew={() => {
            go("/sessions/new");
          }}
        />
      ))}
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
            void fork.run({ session: asking.row.info.id, title }).then((row) => {
              if (row) {
                go(`/sessions/${row.info.id}`);
              }
            });
          }}
        />
      )}
    </nav>
  );
}
