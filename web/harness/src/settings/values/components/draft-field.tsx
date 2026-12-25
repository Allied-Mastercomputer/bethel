import { ErrorText } from "@allied/ui/error-text";
import { Input } from "@allied/ui/input";
import { Textarea } from "@allied/ui/textarea";
import { useId } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import type { SettingShape } from "../../../wire";
import { fromText } from "../model/value";

/** The field of a setting that is written: its text while it is edited, and what is wrong with it. */
export function DraftField({
  label,
  shape,
  text,
  placeholder,
  disabled,
  onText,
  onDone,
}: {
  readonly label: string;
  readonly shape: SettingShape;
  readonly text: string;
  /** What holds while the field is empty. */
  readonly placeholder: string | undefined;
  readonly disabled: boolean;
  readonly onText: (text: string) => void;
  /** The person left the field or pressed Enter. */
  readonly onDone?: () => void;
}) {
  const { t } = useI18n();
  const problemId = useId();
  const read = fromText(shape, text);
  const problem = typeof read === "string" ? read : null;
  const shared = {
    "aria-label": label,
    "aria-invalid": problem === null ? undefined : true,
    "aria-describedby": problem === null ? undefined : problemId,
    value: text,
    placeholder,
    disabled,
    onBlur: onDone,
  };
  const numeric = shape.kind === "whole" || shape.kind === "number";
  return (
    <span className="flex flex-col gap-inline-gap">
      {shape.kind === "list" ? (
        <Textarea
          {...shared}
          className="min-h-control-height font-mono text-label-13-mono"
          onChange={(event) => {
            onText(event.target.value);
          }}
        />
      ) : (
        <Input
          {...shared}
          size="sm"
          inputMode={numeric ? "decimal" : undefined}
          trailing={numeric && shape.unit !== null ? shape.unit : undefined}
          onChange={(event) => {
            onText(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              onDone?.();
            }
          }}
        />
      )}
      {problem !== null && (
        <ErrorText id={problemId}>
          {t(`settings.problem.${problem}`, {
            min: numeric ? (shape.min ?? "") : "",
            max: numeric ? (shape.max ?? "") : "",
          })}
        </ErrorText>
      )}
    </span>
  );
}
