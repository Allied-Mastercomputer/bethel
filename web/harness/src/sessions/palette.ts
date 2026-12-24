import { useNavigate } from "react-router";
import { useI18n } from "../i18n/i18n-context";
import { keybindings } from "../lib/keybindings";
import type { PaletteAction } from "../lib/palette-action";
import { useSessions } from "./queries";

/** The sessions' palette actions: open a new session, and go to any listed session. */
export function useSessionActions(): readonly PaletteAction[] {
  const { t } = useI18n();
  const navigate = useNavigate();
  const sessions = useSessions({});
  const group = t("palette.sessions");
  const rows = sessions.data?.pages.flatMap((page) => page.items) ?? [];
  return [
    {
      id: "session:new",
      group,
      label: t("sessions.new"),
      binding: keybindings.newSession,
      run: () => void navigate("/sessions?new=1"),
    },
    ...rows.map((row): PaletteAction => ({
      id: `session:${row.info.id}`,
      group,
      label: row.info.title,
      keywords: [row.info.id, row.workspace ?? ""],
      run: () => void navigate(`/sessions/${row.info.id}`),
    })),
  ];
}
