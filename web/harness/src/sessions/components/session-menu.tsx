import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@allied/ui/web/dropdown-menu";
import { IconButton } from "@allied/ui/icon-button";
import { MoreHorizontalIcon } from "lucide-react";
import { Fragment, useState } from "react";
import { useNavigate } from "react-router";
import type { SessionRow } from "../../wire";
import { useHarness } from "../../harness/harness-context";
import { useI18n } from "../../i18n/i18n-context";
import { useDeleteSession, useForkSession, useMarkSession, usePinSession, useRenameSession } from "../queries";
import type { RowMenuContext } from "../row-menu";
import { TitleDialog } from "./title-dialog";

/** What can be done with a session wherever it is listed: the app's menu of it, and the dialogs that menu opens. */
export function SessionMenu({
  row,
  onNavigate,
}: {
  readonly row: SessionRow;
  /** Runs before the menu leads to another page. */
  readonly onNavigate?: (() => void) | undefined;
}) {
  const { t } = useI18n();
  const go = useNavigate();
  const { sessionRowMenu } = useHarness();
  const rename = useRenameSession();
  const pin = usePinSession();
  const fork = useForkSession();
  const mark = useMarkSession();
  const remove = useDeleteSession();
  const [asking, setAsking] = useState<"rename" | "fork" | null>(null);
  const session = row.info.id;
  const { title } = row.info;
  const navigate = (to: string) => {
    onNavigate?.();
    void go(to);
  };
  const close = () => {
    setAsking(null);
  };
  const context: RowMenuContext = {
    rename: () => {
      setAsking("rename");
    },
    fork: () => {
      setAsking("fork");
    },
    pin: () => void pin.run({ session, pinned: !row.pinned }),
    mark: (_, unread) => void mark.run({ session, unread }),
    remove: () => void remove.run({ session }),
    navigate,
  };
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton size="icon-sm" label={t("sessions.actions", { title })}>
            <MoreHorizontalIcon aria-hidden />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {sessionRowMenu.map((item) => {
            const Icon = item.icon(row);
            return (
              <Fragment key={item.id}>
                {item.separated && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  variant={item.destructive ? "destructive" : "default"}
                  onSelect={() => {
                    item.select(row, context);
                  }}
                >
                  <Icon aria-hidden />
                  {item.label(row, t)}
                </DropdownMenuItem>
              </Fragment>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
      {asking === "rename" && (
        <TitleDialog
          heading={t("sessions.rename.title")}
          description={t("sessions.rename.description")}
          action={t("sessions.rename.action")}
          initial={title}
          onClose={close}
          onSubmit={(next) => {
            close();
            void rename.run({ session, title: next });
          }}
        />
      )}
      {asking === "fork" && (
        <TitleDialog
          heading={t("sessions.fork.title")}
          description={t("sessions.fork.description")}
          action={t("sessions.fork.action")}
          initial={t("sessions.fork.initial", { title })}
          onClose={close}
          onSubmit={(next) => {
            close();
            void fork.run({ session, title: next }).then((copy) => {
              if (copy) {
                navigate(`/sessions/${copy.info.id}`);
              }
            });
          }}
        />
      )}
    </>
  );
}