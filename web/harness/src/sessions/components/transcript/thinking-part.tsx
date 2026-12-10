import { BrainIcon, ChevronRightIcon } from "lucide-react";
import { useI18n } from "../../../i18n/i18n-context";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@allied/ui/collapsible";
import type { PartProps } from "./part-props";

/** The model's thinking, folded away unless the reader opens it. */
export function ThinkingPart({ part, live }: PartProps<"thinking">) {
  const { t } = useI18n();
  return (
    <Collapsible className="group/thinking rounded-card border border-line-subtle">
      <CollapsibleTrigger className="flex w-full items-center gap-2 px-3 py-2 text-label text-harness-thinking">
        <BrainIcon aria-hidden className="size-4" />
        {t(live ? "transcript.thinking.live" : "transcript.thinking")}
        <ChevronRightIcon
          aria-hidden
          className="ml-auto size-4 transition-transform group-data-[state=open]/thinking:rotate-90"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="px-3 pb-3 text-body whitespace-pre-wrap text-muted-foreground">
        {part.text}
      </CollapsibleContent>
    </Collapsible>
  );
}
