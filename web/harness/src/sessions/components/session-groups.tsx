import type { Workspace } from "../../harness/harness-context";
import { useI18n } from "../../i18n/i18n-context";
import type { SessionGroup } from "../model/groups";
import { SessionRow, type SessionActions } from "./session-row";

/** The sessions under their headings: pinned, then each book and the library. */
export function SessionGroups({
  groups,
  books,
  actions,
}: {
  readonly groups: readonly SessionGroup[];
  readonly books: readonly Workspace[];
  readonly actions: SessionActions;
}) {
  const { t } = useI18n();
  if (groups.length === 0) {
    return <p className="text-body text-muted-foreground">{t("sessions.empty")}</p>;
  }
  const heading = (group: SessionGroup) => {
    switch (group.kind) {
      case "pinned":
        return t("sessions.group.pinned");
      case "library":
        return t("sessions.group.library");
      case "book":
        return books.find((book) => book.id === group.key)?.name ?? group.key;
    }
  };
  return (
    <div className="flex flex-col gap-region-gap">
      {groups.map((group) => (
        <section key={group.key} aria-label={heading(group)} className="flex flex-col gap-row-gap">
          <h2 className="text-label text-text-section">{heading(group)}</h2>
          <ul className="flex flex-col divide-y rounded-card border">
            {group.rows.map((row) => (
              <SessionRow key={row.info.id} row={row} actions={actions} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
