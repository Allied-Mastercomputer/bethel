import type { ComponentType } from "react";
import type { Part } from "../../model/fold";
import { ApprovalPart } from "./approval-part";
import { DiffPart } from "./diff-part";
import { NoticePart } from "./notice-part";
import type { PartProps } from "./part-props";
import { QuestionPart } from "./question-part";
import { TextPart } from "./text-part";
import { ThinkingPart } from "./thinking-part";
import { ToolPart } from "./tool-row";

/** The view of each kind of part. */
const views: { readonly [K in Part["kind"]]: ComponentType<PartProps<K>> } = {
  text: TextPart,
  thinking: ThinkingPart,
  tool: ToolPart,
  diff: DiffPart,
  approval: ApprovalPart,
  question: QuestionPart,
  notice: NoticePart,
};

/** One part, drawn by the view of its kind. */
export function PartView<K extends Part["kind"]>(props: PartProps<K>) {
  const View: ComponentType<PartProps<K>> = views[props.part.kind];
  return <View {...props} />;
}
