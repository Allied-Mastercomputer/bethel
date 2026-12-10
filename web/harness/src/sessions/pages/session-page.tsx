import { useSearchParams } from "react-router";
import { useRequiredParams } from "../../lib/use-required-params";
import { Page } from "@allied/ui/page";
import { SessionConversation } from "../components/conversation/session-conversation";

/** One session: its conversation at the reading width. */
export function SessionPage() {
  const { id } = useRequiredParams("id");
  const [search] = useSearchParams();
  const focus = Number(search.get("seq") ?? Number.NaN);
  return (
    <Page width="chat" className="flex-1">
      <SessionConversation session={id} focus={focus} />
    </Page>
  );
}
