import { Badge } from "@allied/ui/badge";
import { Composer } from "@allied/ui/composer";
import { ErrorText } from "@allied/ui/error-text";
import { ImageIcon, XIcon } from "lucide-react";
import { useState } from "react";
import type { Attachment, Delivery, SlashCommand } from "../../../wire";
import { useI18n } from "../../../i18n/i18n-context";
import { readImage, type PickedImage } from "../../model/attachments";
import { commandAt, complete } from "../../model/slash-command";

/** What the reader sends: the words, when they reach the agent, and what goes along. */
export interface Outgoing {
  readonly text: string;
  readonly when: Delivery;
  readonly attachments: Attachment[];
}

/** An image that goes along with the prompt, which can be taken off. */
function ImageChip({
  name,
  onRemove,
}: {
  readonly name: string;
  readonly onRemove: () => void;
}) {
  const { t } = useI18n();
  return (
    <Badge variant="secondary">
      <ImageIcon aria-hidden />
      {name}
      <button type="button" aria-label={t("composer.remove", { name })} onClick={onRemove}>
        <XIcon aria-hidden className="size-icon-sm" />
      </button>
    </Badge>
  );
}

/**
 * The composer of a conversation: `/` at the start offers the agent's commands, and images can be pasted. While the
 * agent works, a prompt steers it now.
 */
export function PromptComposer({
  initialText,
  running,
  commands,
  onTextChange,
  onSend,
  onStop,
}: {
  readonly initialText: string;
  readonly running: boolean;
  readonly commands: readonly SlashCommand[];
  readonly onTextChange: (text: string) => void;
  readonly onSend: (outgoing: Outgoing) => void;
  readonly onStop: () => void;
}) {
  const { t } = useI18n();
  const [text, setText] = useState(initialText);
  /** What is typed of a command, up to the caret; null outside one. */
  const [typed, setTyped] = useState<string | null>(null);
  const [images, setImages] = useState<readonly PickedImage[]>([]);
  const [problem, setProblem] = useState<string | null>(null);

  const matching = typed === null ? [] : commands.filter(({ name }) => name.startsWith(typed));
  const change = (next: string, command: string | null) => {
    setText(next);
    onTextChange(next);
    setTyped(command);
  };
  const pick = (index: number) => {
    const command = matching[index];
    if (typed !== null && command !== undefined) {
      change(complete(text, typed, command.name), null);
    }
  };
  const attach = async (files: Iterable<File>) => {
    for (const file of files) {
      const read = await readImage(file);
      if (typeof read === "string") {
        setProblem(t(read === "too-large" ? "composer.image.tooLarge" : "composer.image.notImage"));
      } else {
        setProblem(null);
        setImages((current) => [...current, read]);
      }
    }
  };
  const send = () => {
    onSend({
      text: text.trim(),
      when: "steer",
      attachments: images.map(({ mediaType, data }): Attachment => ({ type: "image", media_type: mediaType, data })),
    });
    change("", null);
    setImages([]);
  };

  return (
    <div className="flex flex-col gap-row-gap">
      <Composer
        value={text}
        onValueChange={(next, caret) => {
          change(next, commandAt(next, caret));
        }}
        onSubmit={send}
        onStop={onStop}
        onPaste={(event) => {
          const files = [...event.clipboardData.files];
          if (files.length > 0) {
            event.preventDefault();
            void attach(files);
          }
        }}
        busy={running}
        ready={images.length > 0}
        placeholder={t(running ? "composer.placeholder.running" : "composer.placeholder")}
        sendLabel={t("composer.send")}
        stopLabel={t("composer.cancel")}
        options={{
          label: t("composer.commands"),
          items: matching.map(({ name, args, summary }) => ({
            key: name,
            label: args === null ? `/${name}` : `/${name} ${args}`,
            detail: summary,
          })),
          onPick: pick,
          onDismiss: () => {
            change(text, null);
          },
        }}
        attachments={
          images.length === 0
            ? undefined
            : images.map((image, index) => (
                <ImageChip
                  key={`${image.name}:${String(index)}`}
                  name={image.name}
                  onRemove={() => {
                    setImages((current) => current.filter((other) => other !== image));
                  }}
                />
              ))
        }
      />
      {problem !== null && <ErrorText role="alert">{problem}</ErrorText>}
    </div>
  );
}
