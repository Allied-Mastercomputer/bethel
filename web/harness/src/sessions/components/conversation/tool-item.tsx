import type { RunStatus } from "@allied/ui/status";
import { ToolCall, ToolSection } from "@allied/ui/tool-call";
import { useI18n } from "../../../i18n/i18n-context";
import { useToolPreviews } from "../../../tool-previews/tool-preview";
import type { Work } from "../../model/turn-view";

type Call = Work["calls"][number];

function statusOf(call: Call): RunStatus {
  if (call.kind === "approval") {
    return call.allowed === null ? "waiting" : call.allowed ? "success" : "error";
  }
  return call.outcome === null ? "running" : call.outcome === "ok" ? "success" : "error";
}

/** One tool the agent used or asks to use; opened, it shows what went in, the app's preview and what came out. */
export function ToolItem({ call, workspace }: { readonly call: Call; readonly workspace: string | null }) {
  const { t } = useI18n();
  const previews = useToolPreviews(call.name);
  const status = statusOf(call);
  if (call.kind === "approval") {
    return <ToolCall name={call.name} status={status} summary={call.detail} />;
  }
  const { name, detail, output, result, outcome } = call;
  const shown = [output, result].filter((text) => text !== "").join("\n");
  return (
    <ToolCall
      name={name}
      status={status}
      summary={outcome === "denied" ? `${t("transcript.tool.denied")}${t("list.separator")}${detail}` : detail}
    >
      {detail !== "" && <ToolSection label={t("transcript.tool.input")}>{detail}</ToolSection>}
      {previews.map(({ id, Preview }) => (
        <Preview key={id} call={{ name, detail, output, result, done: outcome !== null, book: workspace }} />
      ))}
      <ToolSection label={t("transcript.tool.output")}>
        {shown === "" ? t("transcript.tool.noOutput") : shown}
      </ToolSection>
    </ToolCall>
  );
}
