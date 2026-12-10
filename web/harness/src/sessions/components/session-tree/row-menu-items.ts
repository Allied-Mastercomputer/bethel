import type { SessionRow } from "../../../wire";
import {
  CircleDotIcon,
  CircleIcon,
  GitForkIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  Trash2Icon,
  type LucideIcon,
} from "lucide-react";
import type { I18nContextValue } from "../../../i18n/i18n-context";
import type { Slot } from "../../../slots/slot-list";

/** What a row menu item can do: the tree's own commands and dialogs, and navigation. */
export interface RowMenuContext {
  readonly rename: (row: SessionRow) => void;
  readonly fork: (row: SessionRow) => void;
  readonly pin: (row: SessionRow) => void;
  readonly mark: (row: SessionRow, unread: boolean) => void;
  readonly remove: (row: SessionRow) => void;
  readonly navigate: (to: string) => void;
}

/** One item of a session row's menu; features add theirs through the composition root. */
export interface SessionRowMenuItem extends Slot {
  readonly icon: (row: SessionRow) => LucideIcon;
  readonly label: (row: SessionRow, t: I18nContextValue["t"]) => string;
  readonly select: (row: SessionRow, context: RowMenuContext) => void;
  readonly destructive?: boolean;
  /** A separator goes before it. */
  readonly separated?: boolean;
}

/** The session feature's own row menu: rename, pin, mark read or unread, fork, delete. */
export const sessionRowMenu: readonly SessionRowMenuItem[] = [
  {
    id: "rename",
    order: 10,
    icon: () => PencilIcon,
    label: (_, t) => t("sessions.rename"),
    select: (row, context) => {
      context.rename(row);
    },
  },
  {
    id: "pin",
    order: 20,
    icon: (row) => (row.pinned ? PinOffIcon : PinIcon),
    label: (row, t) => t(row.pinned ? "sessions.unpin" : "sessions.pin"),
    select: (row, context) => {
      context.pin(row);
    },
  },
  {
    id: "mark",
    order: 30,
    icon: (row) => (row.unread ? CircleIcon : CircleDotIcon),
    label: (row, t) => t(row.unread ? "tree.markRead" : "tree.markUnread"),
    select: (row, context) => {
      context.mark(row, !row.unread);
    },
  },
  {
    id: "fork",
    order: 40,
    icon: () => GitForkIcon,
    label: (_, t) => t("sessions.fork"),
    select: (row, context) => {
      context.fork(row);
    },
  },
  {
    id: "delete",
    order: 90,
    icon: () => Trash2Icon,
    label: (_, t) => t("sessions.delete"),
    destructive: true,
    separated: true,
    select: (row, context) => {
      context.remove(row);
    },
  },
];
