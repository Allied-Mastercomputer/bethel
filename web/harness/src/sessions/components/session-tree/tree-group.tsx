import type { SessionRow } from "../../../wire";
import { ChevronRightIcon, PlusIcon } from "lucide-react";
import { useId, useState } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import { cn } from "@allied/ui/cn";
import { Button } from "@allied/ui/button";
import { IconButton } from "@allied/ui/icon-button";
import type { RowMenuContext, SessionRowMenuItem } from "./row-menu-items";
import { TreeRow } from "./tree-row";
import { useExpanded } from "./tree-state";
import { STEP, watermark } from "./watermark";

/** One group of the tree (a book, or the library chats): its disclosure header with New session, and its rows. */
export function TreeGroup({
  groupKey,
  name,
  rows,
  open,
  menu,
  context,
  onNew,
  onNavigate,
}: {
  readonly groupKey: string;
  readonly name: string;
  readonly rows: readonly SessionRow[];
  readonly open: string | null;
  readonly menu: readonly SessionRowMenuItem[];
  readonly context: RowMenuContext;
  readonly onNew: () => void;
  readonly onNavigate?: (() => void) | undefined;
}) {
  const { t } = useI18n();
  const body = useId();
  const [expanded, toggle] = useExpanded(groupKey === "" ? "library" : `book:${groupKey}`);
  const [shown, setShown] = useState(STEP);
  const visible = watermark(rows, shown, open);
  return (
    <div role="group" aria-label={name} className="flex flex-col">
      <div className="group/header flex items-center gap-inline-gap rounded-control pr-inset-tight [@media(hover:hover)]:hover:bg-sidebar-accent">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={body}
          onClick={toggle}
          className="flex h-control-sm min-w-0 flex-1 items-center gap-row-gap rounded-control pl-inset-tight text-label font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <ChevronRightIcon
            aria-hidden
            className={cn(
              "size-icon shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none",
              expanded && "rotate-90",
            )}
          />
          <span className="truncate">{name}</span>
        </button>
        <IconButton
          label={t("tree.newIn", { name })}
          className="size-control-sm [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/header:opacity-100 [@media(hover:hover)]:group-hover/header:opacity-100"
          onClick={onNew}
        >
          <PlusIcon aria-hidden />
        </IconButton>
      </div>
      {expanded && (
        <div id={body} className="flex flex-col gap-inline-gap">
          {rows.length === 0 ? (
            <p className="py-item-padding-y pl-control-sm text-caption text-muted-foreground">{t("tree.empty")}</p>
          ) : (
            <ul className="flex flex-col gap-inline-gap">
              {visible.rows.map((row) => (
                <TreeRow
                  key={row.info.id}
                  row={row}
                  open={row.info.id === open}
                  menu={menu}
                  context={context}
                  onNavigate={onNavigate}
                />
              ))}
            </ul>
          )}
          {(visible.hidden > 0 || shown > STEP) && (
            <div className="flex gap-inline-gap pl-panel-padding">
              {visible.hidden > 0 && (
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => {
                    setShown(shown + STEP);
                  }}
                >
                  {t("tree.more")}
                </Button>
              )}
              {shown > STEP && (
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => {
                    setShown(STEP);
                  }}
                >
                  {t("tree.less")}
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
