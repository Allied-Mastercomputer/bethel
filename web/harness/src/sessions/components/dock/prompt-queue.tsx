import { Button } from "@allied/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@allied/ui/web/dropdown-menu";
import { Entity, EntityList } from "@allied/ui/entity";
import { IconButton } from "@allied/ui/icon-button";
import { Input } from "@allied/ui/input";
import { ArrowDownIcon, ArrowUpIcon, MoreHorizontalIcon, PencilIcon, SendIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import type { QueuedPrompt } from "../../../wire";
import { useI18n } from "../../../i18n/i18n-context";

/** What the reader can do with a prompt that waits. */
export interface QueueActions {
  readonly edit: (id: number, text: string) => void;
  readonly remove: (id: number) => void;
  readonly sendNow: (id: number) => void;
  /** Puts a prompt before another one, or at the end. */
  readonly move: (id: number, before: number | null) => void;
}

/** One waiting prompt, changed in place. */
function Editing({
  text,
  onSave,
  onCancel,
}: {
  readonly text: string;
  readonly onSave: (text: string) => void;
  readonly onCancel: () => void;
}) {
  const { t } = useI18n();
  const [draft, setDraft] = useState(text);
  return (
    <form
      className="flex items-center gap-inline-gap p-inset"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft.trim());
      }}
    >
      <Input
        aria-label={t("composer.queue.edit")}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
        }}
      />
      <Button type="submit" size="sm" disabled={draft.trim() === ""}>
        {t("composer.queue.save")}
      </Button>
      <Button size="sm" variant="ghost" onClick={onCancel}>
        {t("confirm.cancel")}
      </Button>
    </form>
  );
}

/** The prompts that wait for the turn under way, in the order they will be sent. */
export function PromptQueue({
  queue,
  actions,
}: {
  readonly queue: readonly QueuedPrompt[];
  readonly actions: QueueActions;
}) {
  const { t } = useI18n();
  const [editing, setEditing] = useState<number | null>(null);
  if (queue.length === 0) {
    return null;
  }
  return (
    <section aria-label={t("composer.queue")}>
      <EntityList>
        {queue.map(({ id, text }, index) =>
          editing === id ? (
            <Editing
              key={id}
              text={text}
              onSave={(next) => {
                actions.edit(id, next);
                setEditing(null);
              }}
              onCancel={() => {
                setEditing(null);
              }}
            />
          ) : (
            <Entity
              key={id}
              title={text}
              description={t("composer.queue")}
              trailing={
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <IconButton size="icon-sm" label={t("composer.queue.actions", { text })}>
                      <MoreHorizontalIcon aria-hidden />
                    </IconButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => { actions.sendNow(id); }}>
                      <SendIcon aria-hidden />
                      {t("composer.queue.sendNow")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => { setEditing(id); }}>
                      <PencilIcon aria-hidden />
                      {t("composer.queue.edit")}
                    </DropdownMenuItem>
                    {index > 0 && (
                      <DropdownMenuItem onSelect={() => { actions.move(id, queue[index - 1]?.id ?? null); }}>
                        <ArrowUpIcon aria-hidden />
                        {t("composer.queue.up")}
                      </DropdownMenuItem>
                    )}
                    {index < queue.length - 1 && (
                      <DropdownMenuItem onSelect={() => { actions.move(id, queue[index + 2]?.id ?? null); }}>
                        <ArrowDownIcon aria-hidden />
                        {t("composer.queue.down")}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onSelect={() => { actions.remove(id); }}>
                      <Trash2Icon aria-hidden />
                      {t("composer.queue.remove")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              }
            />
          ),
        )}
      </EntityList>
    </section>
  );
}