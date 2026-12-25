import { Button } from "@allied/ui/button";
import { SidebarItem, SidebarSection } from "@allied/ui/web/sidebar";
import { MessageSquareIcon, PinIcon } from "lucide-react";
import { useState } from "react";
import { Link, useMatch } from "react-router";
import { useHarness, type WorkspaceSwitchInfo } from "../../harness/harness-context";
import { useI18n } from "../../i18n/i18n-context";
import { cutRows, inOrder, STEP } from "../model/session-rows";
import { useSessions } from "../queries";
import { useSessionsLabel } from "../use-sessions-label";
import { SessionDot } from "./session-dot";
import { SessionMenu } from "./session-menu";

const noSwitch = (): WorkspaceSwitchInfo | null => null;

/** The conversations of the open workspace in the sidebar (of every one while none is open), newest first. */
export function RecentSessions({ onNavigate }: { readonly onNavigate?: (() => void) | undefined }) {
  const { t } = useI18n();
  const { useWorkspaceSwitch = noSwitch } = useHarness();
  const title = useSessionsLabel();
  const workspace = useWorkspaceSwitch()?.id;
  const sessions = useSessions(workspace === undefined ? {} : { workspace });
  const open = useMatch("/sessions/:id")?.params.id ?? null;
  const [shown, setShown] = useState(STEP);
  const all = sessions.data?.pages.flatMap((page) => page.items) ?? [];
  const { rows, hidden } = cutRows(inOrder(all), shown, open);
  if (all.length === 0) {
    return null;
  }
  return (
    <>
      <SidebarSection title={title}>
        {rows.map((row) => (
          <SidebarItem
            key={row.info.id}
            asChild
            icon={row.pinned ? PinIcon : MessageSquareIcon}
            active={row.info.id === open}
            trailing={<SessionDot row={row} />}
            action={<SessionMenu row={row} onNavigate={onNavigate} />}
          >
            <Link to={`/sessions/${row.info.id}`} onClick={onNavigate}>
              <span className="truncate">{row.info.title.trim() || t("sessions.untitled")}</span>
            </Link>
          </SidebarItem>
        ))}
      </SidebarSection>
      {hidden > 0 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setShown(shown + STEP);
          }}
        >
          {t("sessions.more", { count: hidden })}
        </Button>
      )}
    </>
  );
}