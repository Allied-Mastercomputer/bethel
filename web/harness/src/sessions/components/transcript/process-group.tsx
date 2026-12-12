import { ChevronRightIcon, LoaderCircleIcon } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import { cn } from "@allied/ui/cn";
import type { GroupView } from "../../model/folding";
import { groupTitle, type Root } from "../../model/process";
import { categoryIcons, reasoningIcon } from "./category-icons";
import type { TranscriptActions } from "./part-props";
import { PartView } from "./part-view";
import { useTitleWords } from "./use-title-words";

type Group = Extract<Root, { kind: "group" }>;

/**
 * A process group: a header (category icon, title, the live call's detail in Standard mode, a chevron shown on hover
 * or focus) and its parts, folded or open within `min(400px, 50vh)` (or without a cap). A running group follows its
 * own bottom; settled reasoning shows its first line while folded.
 */
export function ProcessGroup({
  group,
  view,
  live,
  actions,
}: {
  readonly group: Group;
  readonly view: GroupView;
  readonly live: boolean;
  readonly actions: TranscriptActions;
}) {
  const { t } = useI18n();
  const words = useTitleWords();
  const body = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<boolean | null>(null);
  const running = !group.closed;
  const shown = open ?? view.body !== "collapsed";
  const title = groupTitle(group, words);
  const top = group.counts.toSorted((a, b) => b[1] - a[1])[0]?.[0];
  const Icon = top === undefined ? reasoningIcon : categoryIcons[top];
  const liveCall = running
    ? group.parts.findLast((part) => part.kind === "tool" && part.outcome === null)
    : undefined;
  const detail = view.header === "detail" && liveCall?.kind === "tool" ? liveCall.detail : "";
  const thought = group.parts.findLast((part) => part.kind === "thinking");
  const preview =
    !shown && view.preview && !running && thought?.kind === "thinking"
      ? (thought.text.trim().split("\n")[0] ?? "")
      : "";

  useLayoutEffect(() => {
    if (running && shown) {
      const element = scroller.current;
      if (element !== null) {
        element.scrollTop = element.scrollHeight;
      }
    }
  });

  return (
    <section aria-label={title} className="flex flex-col gap-row-gap">
      {view.header !== "hidden" && (
        <button
          type="button"
          aria-expanded={shown}
          aria-controls={body}
          onClick={() => {
            setOpen(!shown);
          }}
          className="group/header flex min-w-0 items-center gap-row-gap rounded-control text-left text-label text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <span className="relative flex size-icon shrink-0 items-center justify-center">
            {running ? (
              <LoaderCircleIcon
                aria-hidden
                className="size-icon animate-spin motion-reduce:animate-none"
              />
            ) : (
              <Icon aria-hidden className="size-icon" />
            )}
          </span>
          {/* the spinner shows the run; the title keeps full contrast */}
          <span className="min-w-0 truncate">
            {title}
            {detail !== "" && (
              <span className="text-caption">
                {t("list.separator")}
                {detail}
              </span>
            )}
          </span>
          <ChevronRightIcon
            aria-hidden
            className={cn(
              "size-icon shrink-0 transition-transform motion-reduce:transition-none [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/header:opacity-100 [@media(hover:hover)]:group-focus-visible/header:opacity-100",
              shown && "rotate-90",
            )}
          />
        </button>
      )}
      {preview !== "" && (
        <p className="truncate pl-card-padding text-caption text-muted-foreground">{preview}</p>
      )}
      {shown && (
        <div
          id={body}
          ref={scroller}
          className={cn(
            "flex flex-col gap-inline-gap pl-card-padding",
            view.body !== "uncapped" && "max-h-menu-max-height overflow-y-auto",
          )}
        >
          {group.parts.map((part, index) => (
            <PartView
              key={part.seq}
              part={part}
              live={live && index === group.parts.length - 1}
              actions={actions}
            />
          ))}
        </div>
      )}
    </section>
  );
}
