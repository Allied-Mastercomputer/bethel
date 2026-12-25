import { MessageSquareIcon } from "lucide-react";
import { useNavigate } from "react-router";
import { useHarness } from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";
import { formatAgo } from "../lib/format";
import type { PaletteAction } from "../lib/palette-action";
import { useSessions } from "./queries";

/** The sessions of the open workspace (of all, with none open), each a palette action that goes to it. */
export function useSessionActions(workspace: string | undefined): readonly PaletteAction[] {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const { sessionWords } = useHarness();
  const sessions = useSessions(workspace === undefined ? {} : { workspace });
  const rows = sessions.data?.pages.flatMap((page) => page.items) ?? [];
  return rows.map((row, index): PaletteAction => ({
    id: `session:${row.info.id}`,
    group: t(sessionWords?.list ?? "palette.sessions"),
    icon: MessageSquareIcon,
    label: row.info.title,
    meta: formatAgo(row.updated, language),
    keywords: [row.info.id],
    searchOnly: index >= 5,
    run: () => void navigate(`/sessions/${row.info.id}`),
  }));
}
