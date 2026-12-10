import type { ToolOutcome } from "../../../wire";
import { ChevronRightIcon, LoaderCircleIcon } from "lucide-react";
import { useI18n } from "../../../i18n/i18n-context";
import { cn } from "@allied/ui/cn";
import { useToolPreviews } from "../../../tool-previews/tool-preview";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@allied/ui/collapsible";
import { categoryOf } from "../../model/tool-categories";
import { categoryIcons } from "./category-icons";
import type { PartProps } from "./part-props";
import { useTranscriptContext } from "./transcript-context";

const outcomeLabel = {
  ok: null,
  failed: "transcript.tool.failed",
  denied: "transcript.tool.denied",
} as const satisfies Record<ToolOutcome, string | null>;

/**
 * One tool call: its category icon, its name and summary, and a capsule when it failed or was denied; opening it
 * shows its input and output, with the domain previews registered for its tool above the output.
 */
export function ToolPart({ part }: PartProps<"tool">) {
  const { t } = useI18n();
  const { book } = useTranscriptContext();
  const previews = useToolPreviews(part.name);
  const Icon = categoryIcons[categoryOf(part.name)];
  const shown = [part.output, part.result].filter((text) => text !== "").join("\n");
  const capsule = part.outcome === null ? null : outcomeLabel[part.outcome];
  return (
    <Collapsible className="group/tool">
      <CollapsibleTrigger className="flex w-full min-w-0 items-center gap-2 rounded-control py-1 text-left text-label outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [@media(hover:hover)]:hover:bg-surface-hover">
        {part.outcome === null ? (
          <LoaderCircleIcon
            aria-hidden
            className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
          />
        ) : (
          <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        )}
        <span className="shrink-0 font-medium">{part.name}</span>
        <span className="min-w-0 truncate font-mono text-caption text-muted-foreground">
          {part.detail}
        </span>
        {capsule !== null && (
          <span
            className={cn(
              "ml-auto shrink-0 rounded-pill border px-2 text-caption",
              part.outcome === "failed"
                ? "border-status-danger-border text-status-danger-fg"
                : "border-status-warning-border text-status-warning-fg",
            )}
          >
            {t(capsule)}
          </span>
        )}
        <ChevronRightIcon
          aria-hidden
          className={cn(
            "size-4 shrink-0 transition-transform group-data-[state=open]/tool:rotate-90 motion-reduce:transition-none",
            capsule === null && "ml-auto",
          )}
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="flex flex-col gap-2 py-2 pl-6">
        <div className="flex flex-col gap-1">
          <span className="text-caption text-muted-foreground">{t("transcript.tool.input")}</span>
          <pre className="rounded-control bg-surface-sunken p-2 font-mono text-code whitespace-pre-wrap">
            {part.detail === "" ? t("transcript.tool.noInput") : part.detail}
          </pre>
        </div>
        {previews.map(({ id, Preview }) => (
          <Preview
            key={id}
            call={{
              name: part.name,
              detail: part.detail,
              output: part.output,
              result: part.result,
              done: part.outcome !== null,
              book,
            }}
          />
        ))}
        <div className="flex flex-col gap-1">
          <span className="text-caption text-muted-foreground">{t("transcript.tool.output")}</span>
          <pre className="max-h-80 overflow-auto rounded-control bg-surface-sunken p-2 font-mono text-code whitespace-pre-wrap">
            {shown === "" ? t("transcript.tool.noOutput") : shown}
          </pre>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
