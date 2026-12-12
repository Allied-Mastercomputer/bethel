import { BrainIcon, ChevronRightIcon } from "lucide-react";
import { useI18n } from "../../../i18n/i18n-context";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@allied/ui/collapsible";
import type { PartProps } from "./part-props";

/** The model's thinking, folded away unless the reader opens it. */
export function ThinkingPart({ part, live }: PartProps<"thinking">) {
  const { t } = useI18n();
  return (
    <Collapsible className="group/thinking rounded-card border border-line-subtle">
      <CollapsibleTrigger className="flex w-full items-center gap-row-gap px-padding-x py-padding-y text-label text-harness-thinking">
        <BrainIcon aria-hidden className="size-icon" />
        {t(live ? "transcript.thinking.live" : "transcript.thinking")}
        <ChevronRightIcon
          aria-hidden
          className="ml-auto size-icon transition-transform group-data-[state=open]/thinking:rotate-90"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="px-padding-x pb-inset-wide text-body whitespace-pre-wrap text-muted-foreground">
        {part.text}
      </CollapsibleContent>
    </Collapsible>
  );
}
