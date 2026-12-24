import type { SessionRow } from "../../../wire";
import { MoreHorizontalIcon, PinIcon } from "lucide-react";
import { Link } from "react-router";
import { useI18n } from "../../../i18n/i18n-context";
import { cn } from "@allied/ui/cn";
import { IconButton } from "@allied/ui/icon-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@allied/ui/dropdown-menu";
import type { RowMenuContext, SessionRowMenuItem } from "./row-menu-items";
import { rowStatus, type RowStatus } from "./watermark";

const dots: Readonly<Record<RowStatus, string>> = {
  waiting: "bg-status-waiting-fg",
  running: "bg-status-running-fg animate-pulse motion-reduce:animate-none",
  unread: "bg-accent-default",
};

/** One session in the tree: a link with its status dot and pin, and its menu (shown on hover or focus where hover exists). */
export function TreeRow({
  row,
  open,
  menu,
  context,
  onNavigate,
}: {
  readonly row: SessionRow;
  readonly open: boolean;
  readonly menu: readonly SessionRowMenuItem[];
  readonly context: RowMenuContext;
  readonly onNavigate?: (() => void) | undefined;
}) {
  const { t } = useI18n();
  const status = rowStatus(row);
  const title = row.info.title.trim() === "" ? t("tree.untitled") : row.info.title;
  return (
    <li
      className={cn(
        "group flex items-center gap-inline-gap rounded-control pr-inset-tight",
        open
          ? "bg-surface-active text-text-primary"
          : "[@media(hover:hover)]:hover:bg-surface-hover",
      )}
    >
      <Link
        to={`/sessions/${row.info.id}`}
        aria-current={open ? "page" : undefined}
        onClick={onNavigate}
        className="flex h-control-sm min-w-0 flex-1 items-center gap-row-gap rounded-control pl-control-sm text-label outline-none focus-visible:ring-[3px] focus-visible:ring-line-focus/50"
      >
        <span className="truncate">{title}</span>
        {row.pinned && (
          <PinIcon
            className="size-icon-sm shrink-0 text-text-tertiary"
            aria-label={t("sessions.pinned")}
          />
        )}
        {status !== null && (
          <span
            role="img"
            aria-label={t(`tree.status.${status}`)}
            className={cn("ml-auto size-indicator shrink-0 rounded-pill", dots[status])}
          />
        )}
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton
            label={t("sessions.actions", { title })}
            className="size-control-sm data-[state=open]:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100"
          >
            <MoreHorizontalIcon aria-hidden />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {menu.map((item) => {
            const Icon = item.icon(row);
            return [
              item.separated && <DropdownMenuSeparator key={`${item.id}-separator`} />,
              <DropdownMenuItem
                key={item.id}
                variant={item.destructive ? "destructive" : "default"}
                onSelect={() => {
                  item.select(row, context);
                }}
              >
                <Icon aria-hidden />
                {item.label(row, t)}
              </DropdownMenuItem>,
            ];
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
