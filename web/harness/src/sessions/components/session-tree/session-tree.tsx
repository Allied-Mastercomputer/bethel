import type { SessionRow } from "../../../wire";
import { useState } from "react";
import { useMatch, useNavigate } from "react-router";
import { useHarness, type WorkspaceSwitchInfo } from "../../../harness/harness-context";
import { useI18n } from "../../../i18n/i18n-context";
import {
  useDeleteSession,
  useForkSession,
  useMarkSession,
  usePinSession,
  useRenameSession,
  useSessions,
} from "../../queries";
import { newSessionPath } from "../../model/new-session";
import { TitleDialog } from "../title-dialog";
import type { RowMenuContext, SessionRowMenuItem } from "./row-menu-items";
import { TreeGroup } from "./tree-group";
import { treeGroups } from "./watermark";

type Asking =
  | { readonly kind: "rename"; readonly row: SessionRow }
  | { readonly kind: "fork"; readonly row: SessionRow };

const noSwitch = (): WorkspaceSwitchInfo | null => null;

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
  const { useWorkspaces, useWorkspaceSwitch = noSwitch } = useHarness();
  const workspaces = useWorkspaces();
  const current = useWorkspaceSwitch()?.id;
  const books = current === undefined ? workspaces : workspaces.filter(({ id }) => id === current);
  const open = useMatch("/sessions/:id")?.params.id ?? null;
  const rename = useRenameSession();
  const pin = usePinSession();
  const fork = useForkSession();
  const mark = useMarkSession();
  const remove = useDeleteSession();
  const [asking, setAsking] = useState<Asking | null>(null);
  const all = sessions.data?.pages.flatMap((page) => page.items) ?? [];
  const rows = current === undefined ? all : all.filter((row) => row.workspace === current);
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
  const library = current === undefined ? groups.filter((group) => group.kind === "library") : [];
  const bookGroups = groups.filter((group) => group.kind === "book");

  return (
    <nav aria-label={t("tree.label")} className="flex flex-col gap-section-gap">
      <div className="flex flex-col gap-inline-gap">
        <h2 className="px-inset-tight text-caption font-medium text-text-tertiary">
          {t(current === undefined ? "tree.books" : "sessions.title")}
        </h2>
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
              go(newSessionPath(group.key));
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
            go(newSessionPath(null));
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
