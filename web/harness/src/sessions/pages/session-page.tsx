import { useSearchParams } from "react-router";
import { useI18n } from "../../i18n/i18n-context";
import { useRequiredParams } from "../../lib/use-required-params";
import { Page } from "@allied/ui/page";
import { SessionConversation } from "../components/conversation/session-conversation";

/** One session: its conversation at the reading width. */
export function SessionPage() {
  const { t } = useI18n();
  const { id } = useRequiredParams("id");
  const [search] = useSearchParams();
  const focus = Number(search.get("seq") ?? Number.NaN);
  return (
    <Page width="chat" className="flex-1">
      <SessionConversation
        session={id}
        focus={focus}
        trail={[{ label: t("sessions.title"), to: "/sessions" }]}
      />
    </Page>
  );
}
