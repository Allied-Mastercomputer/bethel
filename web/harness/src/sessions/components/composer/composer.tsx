import type { Attachment, Delivery, SlashCommand, WorkRef } from "../../../wire";
import { PaperclipIcon, SendHorizontalIcon, SquareIcon } from "lucide-react";
import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { useI18n } from "../../../i18n/i18n-context";
import { Button } from "@allied/ui/button";
import { IconButton } from "@allied/ui/icon-button";
import { Textarea } from "@allied/ui/textarea";
import { readImage, unitAttachment, type PickedImage } from "../../model/attachments";
import { complete, triggerAt, type Trigger } from "../../model/trigger";
import { AttachmentChips } from "./attachment-chips";
import { SuggestionList, type Suggestion } from "./suggestion-list";

/** What the composer sends. */
export interface Outgoing {
  readonly text: string;
  readonly when: Delivery;
  readonly attachments: Attachment[];
}

/**
 * The prompt field: Enter sends (never while an input method is composing), Shift+Enter breaks the line, `/` at the
 * start offers the session's commands and `@` offers the workspace's units. While a turn runs, a prompt steers it or
 * waits in the queue.
 */
export function Composer({
  initialText,
  running,
  commands,
  units,
  onTextChange,
  onMentionQuery,
  onSend,
  onCancel,
}: {
  readonly initialText: string;
  readonly running: boolean;
  readonly commands: readonly SlashCommand[];
  /** The units matching the mention being typed. */
  readonly units: readonly WorkRef[];
  readonly onTextChange: (text: string) => void;
  readonly onMentionQuery: (query: string | null) => void;
  readonly onSend: (outgoing: Outgoing) => void;
  readonly onCancel: () => void;
}) {
  const { t } = useI18n();
  const listId = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(initialText);
  const [trigger, setTrigger] = useState<Trigger | null>(null);
  const [selected, setSelected] = useState(0);
  const [mentioned, setMentioned] = useState<WorkRef[]>([]);
  const [images, setImages] = useState<PickedImage[]>([]);
  const [when, setWhen] = useState<Delivery>("steer");
  const [problem, setProblem] = useState<string | null>(null);

  const suggestions: Suggestion[] =
    trigger?.kind === "command"
      ? commands
          .filter((command) => command.name.startsWith(trigger.query))
          .map((command) => ({
            key: command.name,
            label: `/${command.name}${command.args === null ? "" : ` ${command.args}`}`,
            detail: command.summary,
          }))
      : trigger?.kind === "mention"
        ? units.map((unit) => ({
            key: `${unit.kind}:${unit.key}`,
            label: unit.label,
            detail: unit.key,
          }))
        : [];
  const open = suggestions.length > 0;

  const update = (next: string, caret: number) => {
    setText(next);
    onTextChange(next);
    const found = triggerAt(next, caret);
    setTrigger(found);
    setSelected(0);
    onMentionQuery(found?.kind === "mention" ? found.query : null);
  };

  const pick = (index: number) => {
    if (trigger === null) {
      return;
    }
    let insert: string;
    if (trigger.kind === "command") {
      const command = commands.filter((c) => c.name.startsWith(trigger.query))[index];
      if (command === undefined) {
        return;
      }
      insert = `/${command.name}`;
    } else {
      const unit = units[index];
      if (unit === undefined) {
        return;
      }
      insert = `@${unit.label}`;
      setMentioned((current) =>
        current.some((u) => u.kind === unit.kind && u.key === unit.key)
          ? current
          : [...current, unit],
      );
    }
    const done = complete(text, trigger, insert);
    update(done.text, done.caret);
    setTrigger(null);
    onMentionQuery(null);
    requestAnimationFrame(() => {
      field.current?.setSelectionRange(done.caret, done.caret);
    });
  };

  const send = () => {
    const prompt = text.trim();
    if (prompt === "" && images.length === 0) {
      return;
    }
    onSend({
      text: prompt,
      when,
      attachments: [
        ...mentioned.map(unitAttachment),
        ...images.map((image): Attachment => ({
          type: "image",
          media_type: image.mediaType,
          data: image.data,
        })),
      ],
    });
    update("", 0);
    setMentioned([]);
    setImages([]);
  };

  const addFiles = async (files: Iterable<File>) => {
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

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing) {
      return;
    }
    if (open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        setSelected((current) => (current + step + suggestions.length) % suggestions.length);
        return;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        pick(selected);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setTrigger(null);
        onMentionQuery(null);
        return;
      }
    }
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  };

  return (
    <div className="flex flex-col gap-row-gap">
      {open && (
        <SuggestionList
          id={listId}
          label={t(trigger?.kind === "command" ? "composer.commands" : "composer.mentions")}
          items={suggestions}
          selected={selected}
          onPick={pick}
        />
      )}
      <AttachmentChips
        units={mentioned}
        images={images}
        onRemoveUnit={(index) => {
          setMentioned((current) => current.filter((_, i) => i !== index));
        }}
        onRemoveImage={(index) => {
          setImages((current) => current.filter((_, i) => i !== index));
        }}
      />
      <div className="flex flex-col gap-row-gap rounded-card border bg-surface-raised p-inset focus-within:border-ring">
        <Textarea
          ref={field}
          aria-label={t("composer.field")}
          placeholder={t(running ? "composer.placeholder.running" : "composer.placeholder")}
          className="max-h-(--spacing-composer-max-height) min-h-(--spacing-composer-min-height) resize-none border-0 bg-transparent p-inset-tight text-prose shadow-none focus-visible:ring-0 dark:bg-transparent"
          value={text}
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open ? `${listId}-${String(selected)}` : undefined}
          aria-autocomplete="list"
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => {
            update(event.target.value, event.target.selectionStart);
          }}
          onKeyDown={onKeyDown}
          onPaste={(event: ClipboardEvent<HTMLTextAreaElement>) => {
            const files = [...event.clipboardData.files];
            if (files.length > 0) {
              event.preventDefault();
              void addFiles(files);
            }
          }}
        />
        <div className="flex items-center gap-row-gap">
          <input
            ref={picker}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(event) => {
              void addFiles(event.target.files ?? []);
              event.target.value = "";
            }}
          />
          <IconButton label={t("composer.attach")} onClick={() => picker.current?.click()}>
            <PaperclipIcon aria-hidden />
          </IconButton>
          {running && (
            <div
              role="radiogroup"
              aria-label={t("composer.when")}
              className="flex rounded-control border p-inset-tight"
            >
              {(["steer", "queue"] as const).map((choice) => (
                <button
                  key={choice}
                  type="button"
                  role="radio"
                  aria-checked={when === choice}
                  className="rounded-control px-item-padding-x py-item-padding-y text-label aria-checked:bg-surface-hover aria-checked:text-text-primary"
                  onClick={() => {
                    setWhen(choice);
                  }}
                >
                  {t(`composer.when.${choice}`)}
                </button>
              ))}
            </div>
          )}
          <span className="ml-auto" />
          {running && (
            <Button variant="outline" onClick={onCancel}>
              <SquareIcon aria-hidden />
              {t("composer.cancel")}
            </Button>
          )}
          <IconButton
            variant="default"
            label={t("composer.send")}
            disabled={text.trim() === "" && images.length === 0}
            onClick={send}
          >
            <SendHorizontalIcon aria-hidden />
          </IconButton>
        </div>
      </div>
      {problem !== null && (
        <p role="alert" className="text-caption text-status-danger-fg">
          {problem}
        </p>
      )}
    </div>
  );
}
