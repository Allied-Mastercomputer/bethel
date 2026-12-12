import type { SessionRow as Row } from "../../wire";
import {
  GitForkIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  Trash2Icon,
} from "lucide-react";
import { Link } from "react-router";
import { useI18n } from "../../i18n/i18n-context";
import { formatAgo, formatCost } from "../../lib/format";
import { Badge } from "@allied/ui/badge";
import { IconButton } from "@allied/ui/icon-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@allied/ui/dropdown-menu";
import { SessionStateBadge } from "./session-state-badge";

/** What the reader can do to a session from the list. */
export interface SessionActions {
  readonly onRename: (row: Row) => void;
  readonly onPin: (row: Row) => void;
  readonly onFork: (row: Row) => void;
  readonly onDelete: (row: Row) => void;
}

/** One session of the list: a link to it, where it is, what it waits for, and its actions. */
export function SessionRow({
  row,
  actions,
}: { readonly row: Row } & { readonly actions: SessionActions }) {
  const { t, language } = useI18n();
  const meta = [
    row.settings.model ?? row.info.model,
    formatAgo(row.updated, language),
    row.usage.cost_micros === null ? null : formatCost(row.usage.cost_micros, language),
  ].filter((part): part is string => part !== null);
  return (
    <li className="flex items-center gap-row-gap p-inset hover:bg-surface-hover">
      <Link
        to={`/sessions/${row.info.id}`}
        className="flex min-w-0 flex-1 flex-col gap-inline-gap rounded-control p-inset outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="flex items-center gap-row-gap">
          {row.pinned && (
            <PinIcon className="size-icon-sm text-muted-foreground" aria-label={t("sessions.pinned")} />
          )}
          <span className="truncate text-body font-medium">{row.info.title}</span>
        </span>
        <span className="flex flex-wrap items-center gap-row-gap text-caption text-muted-foreground">
          <SessionStateBadge state={row.info.state} />
          {row.waiting && <Badge variant="waiting">{t(`sessions.waiting.${row.waiting}`)}</Badge>}
          <span>{meta.join(t("list.separator"))}</span>
        </span>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton label={t("sessions.actions", { title: row.info.title })}>
            <MoreHorizontalIcon aria-hidden />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onSelect={() => {
              actions.onRename(row);
            }}
          >
            <PencilIcon aria-hidden />
            {t("sessions.rename")}
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              actions.onPin(row);
            }}
          >
            {row.pinned ? <PinOffIcon aria-hidden /> : <PinIcon aria-hidden />}
            {t(row.pinned ? "sessions.unpin" : "sessions.pin")}
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              actions.onFork(row);
            }}
          >
            <GitForkIcon aria-hidden />
            {t("sessions.fork")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              actions.onDelete(row);
            }}
          >
            <Trash2Icon aria-hidden />
            {t("sessions.delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
