import { Badge } from "@allied/ui/badge";
import { Composer } from "@allied/ui/composer";
import { ErrorText } from "@allied/ui/error-text";
import { IconButton } from "@allied/ui/icon-button";
import { Segmented } from "@allied/ui/segmented";
import { AtSignIcon, ImageIcon, PaperclipIcon, XIcon, type LucideIcon } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import type { Attachment, Delivery, SlashCommand, WorkRef } from "../../../wire";
import { useI18n } from "../../../i18n/i18n-context";
import { readImage, unitAttachment, type PickedImage } from "../../model/attachments";
import { complete, triggerAt, type Trigger } from "../../model/trigger";

/** What the reader sends: the words, when they reach the agent, and what goes along. */
export interface Outgoing {
  readonly text: string;
  readonly when: Delivery;
  readonly attachments: Attachment[];
}

const deliveries = ["steer", "queue"] as const satisfies readonly Delivery[];

const sameUnit = (a: WorkRef) => (b: WorkRef) => a.kind === b.kind && a.key === b.key;

/** One thing that goes along with the prompt, which can be taken off. */
function AttachedChip({
  icon: Icon,
  name,
  onRemove,
}: {
  readonly icon: LucideIcon;
  readonly name: string;
  readonly onRemove: () => void;
}) {
  const { t } = useI18n();
  return (
    <Badge variant="secondary">
      <Icon aria-hidden />
      {name}
      <button type="button" aria-label={t("composer.remove", { name })} onClick={onRemove}>
        <XIcon aria-hidden className="size-icon-sm" />
      </button>
    </Badge>
  );
}

/**
 * The composer of a conversation: `/` at the start offers the agent's commands, `@` the units of the workspace, and
 * images can be picked or pasted. While the agent works, a prompt steers it now or waits its turn.
 */
export function PromptComposer({
  initialText,
  running,
  commands,
  units,
  settings,
  onTextChange,
  onMention,
  onSend,
  onStop,
}: {
  readonly initialText: string;
  readonly running: boolean;
  readonly commands: readonly SlashCommand[];
  /** The units that match the mention being written. */
  readonly units: readonly WorkRef[];
  /** The controls of the agent's settings, in the composer's bottom row. */
  readonly settings?: ReactNode;
  readonly onTextChange: (text: string) => void;
  readonly onMention: (query: string | null) => void;
  readonly onSend: (outgoing: Outgoing) => void;
  readonly onStop: () => void;
}) {
  const { t } = useI18n();
  const picker = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(initialText);
  const [trigger, setTrigger] = useState<Trigger | null>(null);
  const [mentioned, setMentioned] = useState<readonly WorkRef[]>([]);
  const [images, setImages] = useState<readonly PickedImage[]>([]);
  const [when, setWhen] = useState<Delivery>("steer");
  const [problem, setProblem] = useState<string | null>(null);

  const matching = trigger?.kind === "command" ? commands.filter(({ name }) => name.startsWith(trigger.query)) : [];
  const items =
    trigger?.kind === "mention"
      ? units.map((unit) => ({ key: `${unit.kind}:${unit.key}`, label: unit.label, detail: unit.key }))
      : matching.map(({ name, args, summary }) => ({
          key: name,
          label: args === null ? `/${name}` : `/${name} ${args}`,
          detail: summary,
        }));

  const change = (next: string, found: Trigger | null) => {
    setText(next);
    onTextChange(next);
    setTrigger(found);
    onMention(found?.kind === "mention" ? found.query : null);
  };
  const pick = (index: number) => {
    const unit = units[index];
    if (trigger?.kind === "mention" && unit !== undefined) {
      setMentioned((current) => (current.some(sameUnit(unit)) ? current : [...current, unit]));
      change(complete(text, trigger, `@${unit.label}`).text, null);
    }
    const command = matching[index];
    if (trigger?.kind === "command" && command !== undefined) {
      change(complete(text, trigger, `/${command.name}`).text, null);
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
      when,
      attachments: [
        ...mentioned.map(unitAttachment),
        ...images.map(({ mediaType, data }): Attachment => ({ type: "image", media_type: mediaType, data })),
      ],
    });
    change("", null);
    setMentioned([]);
    setImages([]);
  };

  return (
    <div className="flex flex-col gap-row-gap">
      <Composer
        value={text}
        onValueChange={(next, caret) => {
          change(next, triggerAt(next, caret));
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
          label: t(trigger?.kind === "mention" ? "composer.mentions" : "composer.commands"),
          items,
          onPick: pick,
          onDismiss: () => {
            change(text, null);
          },
        }}
        attachments={
          mentioned.length + images.length === 0 ? undefined : (
            <>
              {mentioned.map((unit) => (
                <AttachedChip
                  key={`${unit.kind}:${unit.key}`}
                  icon={AtSignIcon}
                  name={unit.label}
                  onRemove={() => {
                    setMentioned((current) => current.filter((other) => !sameUnit(unit)(other)));
                  }}
                />
              ))}
              {images.map((image, index) => (
                <AttachedChip
                  key={`${image.name}:${String(index)}`}
                  icon={ImageIcon}
                  name={image.name}
                  onRemove={() => {
                    setImages((current) => current.filter((other) => other !== image));
                  }}
                />
              ))}
            </>
          )
        }
        tools={
          <>
            <IconButton size="icon-sm" label={t("composer.attach")} onClick={() => picker.current?.click()}>
              <PaperclipIcon aria-hidden />
            </IconButton>
            {running ? (
              <Segmented
                label={t("composer.when")}
                value={when}
                options={deliveries.map((value) => ({ value, label: t(`composer.when.${value}`) }))}
                onValueChange={setWhen}
              />
            ) : (
              settings
            )}
          </>
        }
      />
      <input
        ref={picker}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          void attach([...(event.target.files ?? [])]);
          event.target.value = "";
        }}
      />
      {problem !== null && <ErrorText role="alert">{problem}</ErrorText>}
    </div>
  );
}
