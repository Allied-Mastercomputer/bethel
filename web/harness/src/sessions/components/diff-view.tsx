import { QueryView } from "../../api/query-view";
import { useI18n } from "../../i18n/i18n-context";
import { useSessionHistory } from "../queries";
import { DiffTable } from "./transcript/diff-part";

/** The file change at a session place, read from the session's history; props only, for the side panel. */
export function DiffView({ session, seq }: { readonly session: string; readonly seq: number }) {
  const { t } = useI18n();
  const history = useSessionHistory(session);
  return (
    <QueryView query={history}>
      {(page) => {
        const entry = page.items.find((item) => item.seq === seq);
        return entry?.event.type === "diff" ? (
          <DiffTable path={entry.event.path} lines={entry.event.lines} />
        ) : (
          <p className="text-body text-muted-foreground">{t("panel.diff.gone")}</p>
        );
      }}
    </QueryView>
  );
}
