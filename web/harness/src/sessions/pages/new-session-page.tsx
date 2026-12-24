import { Composer } from "@allied/ui/composer";
import { ErrorText } from "@allied/ui/error-text";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@allied/ui/select";
import { StartScreen, StartScreenMark } from "@allied/ui/workspace-shell";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useApiErrorMessage } from "../../api/api-error";
import { PageCrumbs } from "../../frame/page-crumbs";
import { useHarness, type SessionStart } from "../../harness/harness-context";
import { useI18n } from "../../i18n/i18n-context";
import { drafts } from "../model/draft-store";
import { firstTitle } from "../model/first-title";
import { NO_WORKSPACE, startWorkspace } from "../model/new-session";
import { useOpenSession, usePrompt } from "../queries";

const plainStart = (): SessionStart => ({});
const noSwitch = () => null;

/**
 * The start of a conversation: the question, the composer and what one may ask. The first message opens the session,
 * in the workspace the address names (`?workspace=`), the open one, or the one the reader picks, and names it.
 */
export function NewSessionPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const message = useApiErrorMessage();
  const { useSessionStart = plainStart, useWorkspaces, useWorkspaceSwitch = noSwitch } = useHarness();
  const workspaces = useWorkspaces();
  const [search, setSearch] = useSearchParams();
  const workspace = startWorkspace(search.get("workspace"), useWorkspaceSwitch()?.id);
  const start = useSessionStart(workspace);
  const open = useOpenSession();
  const prompt = usePrompt();
  const [text, setText] = useState("");

  const send = async (first: string) => {
    const row = await open.run({ title: firstTitle(first), ...(workspace === null ? {} : { workspace }) });
    if (row === undefined) {
      return;
    }
    const session = row.info.id;
    await prompt.run({ session, text: first, when: "steer", attachments: [] }).catch(() => {
      // the session is there: its composer keeps the message, to be sent again
      drafts.save(session, first);
    });
    await navigate(`/sessions/${session}`, { replace: true });
  };

  return (
    <>
      <PageCrumbs crumbs={[{ label: t("sessions.title"), to: "/sessions" }, { label: t("sessions.new") }]} />
      <StartScreen
        title={start.title ?? t("sessions.start.title")}
        description={start.description ?? t("sessions.start.description")}
        suggestionsLabel={t("sessions.start.suggestions")}
        suggestions={(start.suggestions ?? []).map((suggestion) => ({
          ...suggestion,
          onSelect: () => {
            setText(suggestion.text);
          },
        }))}
        status={start.status}
        className="flex-1"
      >
        {start.mark !== undefined && <StartScreenMark>{start.mark}</StartScreenMark>}
        <Composer
          value={text}
          onValueChange={setText}
          busy={open.isPending || prompt.isPending}
          onSubmit={(first) => {
            // the reason shows under the composer, which keeps the text
            send(first).catch(() => undefined);
          }}
          placeholder={start.placeholder ?? t("sessions.start.placeholder")}
          sendLabel={t("sessions.start.send")}
          stopLabel={t("sessions.start.sending")}
          tools={
            workspaces.length > 0 && (
              <Select
                value={workspace ?? NO_WORKSPACE}
                onValueChange={(picked) => {
                  setSearch({ workspace: picked }, { replace: true });
                }}
              >
                <SelectTrigger size="sm" aria-label={t("sessions.start.where")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_WORKSPACE}>{t("tree.library")}</SelectItem>
                  {workspaces.map(({ id, name }) => (
                    <SelectItem key={id} value={id}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )
          }
        />
        {open.isError && <ErrorText>{message(open.error)}</ErrorText>}
      </StartScreen>
    </>
  );
}
