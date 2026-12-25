import { FileDiffIcon } from "lucide-react";
import { splitParam, type PanelTabKind } from "../panel/panel-types";
import { ChangeView } from "./components/change-view";

/** The parameters of a file change tab: the session and the place of its diff event. */
export interface DiffTab {
  readonly session: string;
  readonly seq: number;
}

/** A file change from a session in the side panel: `session/seq`. */
export const diffPanel: PanelTabKind<DiffTab> = {
  kind: "diff",
  icon: FileDiffIcon,
  parse: (param) => {
    const parts = splitParam(param);
    const seq = Number(parts?.[1]);
    return parts !== null && Number.isInteger(seq) && seq > 0 ? { session: parts[0], seq } : null;
  },
  format: ({ session, seq }) => `${session}/${String(seq)}`,
  title: ({ seq }, t) => t("panel.kind.diff", { seq }),
  View: ({ params }) => (
    <div className="h-full p-panel-padding">
      <ChangeView session={params.session} seq={params.seq} />
    </div>
  ),
};
