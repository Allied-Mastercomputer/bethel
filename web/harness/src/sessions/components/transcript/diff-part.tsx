import type { DiffRow } from "../../../wire";
import { FileDiffIcon, PanelRightOpenIcon } from "lucide-react";
import { useI18n } from "../../../i18n/i18n-context";
import { cn } from "@allied/ui/cn";
import { IconButton } from "@allied/ui/icon-button";
import type { PartProps } from "./part-props";

const rowClass = {
  added: "bg-diff-add",
  removed: "bg-diff-del",
  context: "",
  hunk: "text-diff-hunk",
} as const satisfies Record<DiffRow["change"], string>;

const marks = { added: "+", removed: "-", context: " ", hunk: "@" } as const satisfies Record<
  DiffRow["change"],
  string
>;

/** A file change as a unified diff; line numbers show from `sm` up. `onOpen` adds a control that opens it beside. */
export function DiffTable({
  path,
  lines,
  onOpen,
}: {
  readonly path: string;
  readonly lines: readonly DiffRow[];
  readonly onOpen?: (() => void) | undefined;
}) {
  const { t } = useI18n();
  return (
    <figure className="overflow-hidden rounded-card border">
      <figcaption className="flex items-center gap-2 border-b px-3 py-1 font-mono text-caption">
        <FileDiffIcon aria-hidden className="size-4 text-tool-write" />
        <span className="min-w-0 flex-1 break-all">{path}</span>
        {onOpen && (
          <IconButton label={t("transcript.diff.open")} className="size-7" onClick={onOpen}>
            <PanelRightOpenIcon aria-hidden />
          </IconButton>
        )}
      </figcaption>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse font-mono text-code">
          <tbody>
            {lines.map((line, index) => (
              <tr key={index} className={cn(rowClass[line.change])}>
                <td className="hidden w-10 px-2 text-right text-diff-line-number select-none sm:table-cell">
                  {line.old ?? ""}
                </td>
                <td className="hidden w-10 px-2 text-right text-diff-line-number select-none sm:table-cell">
                  {line.new ?? ""}
                </td>
                <td className="w-4 px-1 text-diff-line-number select-none">{marks[line.change]}</td>
                <td className="pr-3 whitespace-pre-wrap">{line.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/** A file change in the transcript. */
export function DiffPart({ part, actions }: PartProps<"diff">) {
  const open = actions.openDiff;
  return (
    <DiffTable
      path={part.path}
      lines={part.lines}
      onOpen={
        open &&
        (() => {
          open(part.seq);
        })
      }
    />
  );
}
