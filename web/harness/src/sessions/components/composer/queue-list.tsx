import type { QueuedPrompt } from "../../../wire";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  PencilIcon,
  SendIcon,
  Trash2Icon,
} from "lucide-react";
import { useState } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import { IconButton } from "@allied/ui/icon-button";
import { Input } from "@allied/ui/input";

/**
 * Prompts that wait for the turn in flight; before one reaches the agent it can be sent now (as a steer), moved,
 * edited or taken out.
 */
export function QueueList({
  queue,
  onEdit,
  onRemove,
  onSendNow,
  onMove,
}: {
  readonly queue: readonly QueuedPrompt[];
  readonly onEdit: (id: number, text: string) => void;
  readonly onRemove: (id: number) => void;
  readonly onSendNow: (id: number) => void;
  /** Moves a prompt before another one, or to the end without one. */
  readonly onMove: (id: number, before: number | null) => void;
}) {
  const { t } = useI18n();
  const [editing, setEditing] = useState<{ id: number; text: string } | null>(null);
  if (queue.length === 0) {
    return null;
  }
  return (
    <section aria-label={t("composer.queue")} className="flex flex-col gap-inline-gap">
      <h2 className="text-caption text-muted-foreground">{t("composer.queue")}</h2>
      <ol className="flex flex-col gap-inline-gap">
        {queue.map((item, index) => (
          <li
            key={item.id}
            className="flex items-center gap-row-gap rounded-control border bg-surface-sunken px-item-padding-x py-item-padding-y"
          >
            {editing?.id === item.id ? (
              <Input
                aria-label={t("composer.queue.edit")}
                value={editing.text}
                onChange={(event) => {
                  setEditing({ id: item.id, text: event.target.value });
                }}
              />
            ) : (
              <span className="min-w-0 flex-1 truncate text-body">{item.text}</span>
            )}
            {editing?.id === item.id ? (
              <IconButton
                label={t("composer.queue.save")}
                disabled={editing.text.trim() === ""}
                onClick={() => {
                  onEdit(item.id, editing.text.trim());
                  setEditing(null);
                }}
              >
                <CheckIcon aria-hidden />
              </IconButton>
            ) : (
              <IconButton
                label={t("composer.queue.edit")}
                onClick={() => {
                  setEditing({ id: item.id, text: item.text });
                }}
              >
                <PencilIcon aria-hidden />
              </IconButton>
            )}
            <IconButton
              label={t("composer.queue.sendNow")}
              onClick={() => {
                onSendNow(item.id);
              }}
            >
              <SendIcon aria-hidden />
            </IconButton>
            {index > 0 && (
              <IconButton
                label={t("composer.queue.up")}
                onClick={() => {
                  onMove(item.id, queue[index - 1]?.id ?? null);
                }}
              >
                <ArrowUpIcon aria-hidden />
              </IconButton>
            )}
            {index < queue.length - 1 && (
              <IconButton
                label={t("composer.queue.down")}
                onClick={() => {
                  onMove(item.id, queue[index + 2]?.id ?? null);
                }}
              >
                <ArrowDownIcon aria-hidden />
              </IconButton>
            )}
            <IconButton
              label={t("composer.queue.remove")}
              onClick={() => {
                onRemove(item.id);
              }}
            >
              <Trash2Icon aria-hidden />
            </IconButton>
          </li>
        ))}
      </ol>
    </section>
  );
}
