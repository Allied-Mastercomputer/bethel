import { DiffView } from "@allied/ui/web/diff-view";
import { QueryView } from "../../api/query-view";
import { useI18n } from "../../i18n/i18n-context";
import { diffTexts } from "../model/turn-view";
import { useSessionHistory } from "../queries";

/** The change to one file at a place of a session, for the side panel. */
export function ChangeView({ session, seq }: { readonly session: string; readonly seq: number }) {
  const { t } = useI18n();
  const history = useSessionHistory(session);
  return (
    <QueryView query={history}>
      {({ items }) => {
        const event = items.find((item) => item.seq === seq)?.event;
        return event?.type === "diff" ? (
          <DiffView path={event.path} {...diffTexts(event.lines)} className="h-full" />
        ) : (
          <p className="text-copy-14 text-text-secondary">{t("panel.diff.gone")}</p>
        );
      }}
    </QueryView>
  );
}