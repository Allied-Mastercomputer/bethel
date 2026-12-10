import { Markdown } from "@allied/ui/markdown";
import type { PartProps } from "./part-props";

/** The agent's answer text, as markdown. */
export function TextPart({ part, live }: PartProps<"text">) {
  return <Markdown text={part.text} streaming={live} />;
}
