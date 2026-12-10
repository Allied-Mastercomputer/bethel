import type { Level } from "../../../wire";
import { cn } from "@allied/ui/cn";
import type { PartProps } from "./part-props";

const levelClass = {
  info: "text-muted-foreground",
  warn: "text-status-warning-fg",
  fail: "text-status-danger-fg",
} as const satisfies Record<Level, string>;

/** A line from the host about the turn: a retry, a limit, a failure. */
export function NoticePart({ part }: PartProps<"notice">) {
  return (
    <p
      role={part.level === "fail" ? "alert" : undefined}
      className={cn("text-caption", levelClass[part.level])}
    >
      {part.text}
    </p>
  );
}
