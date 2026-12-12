import type { Effort, ModelChoice, SessionChoices, SessionSettings } from "../../../wire";
import { CheckIcon, CpuIcon } from "lucide-react";
import { useState } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import { cn } from "@allied/ui/cn";
import { Button } from "@allied/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@allied/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@allied/ui/popover";

/** The value of the host's default model in the list. */
const HOST_DEFAULT = "*";

/** A search field shows only above this many models. */
const SEARCH_ABOVE = 4;

/**
 * How well `query` matches `text`: 2 for a prefix, 1 for a case-insensitive subsequence, 0 for no match (the list's
 * filter, prefix matches first).
 */
export function modelMatch(text: string, query: string): number {
  const haystack = text.toLowerCase();
  const needle = query.toLowerCase().trim();
  if (needle === "" || haystack.startsWith(needle)) {
    return 2;
  }
  let at = 0;
  for (const char of haystack) {
    if (char === needle[at]) {
      at += 1;
    }
    if (at === needle.length) {
      return 1;
    }
  }
  return 0;
}

/** The models by backend, in the order the host lists them. */
function byBackend(models: readonly ModelChoice[]): [string, ModelChoice[]][] {
  const groups = new Map<string, ModelChoice[]>();
  for (const model of models) {
    groups.set(model.backend, [...(groups.get(model.backend) ?? []), model]);
  }
  return [...groups.entries()];
}

/**
 * The model seat: one chip ("strong · High") opening a list of models grouped by backend, with a search above four
 * models (↑/↓, Enter, Escape) and the thinking efforts below; a change applies to the next turn. Below `sm` the chip
 * shows its icon only.
 */
export function ModelSeat({
  settings,
  choices,
  onChange,
}: {
  readonly settings: SessionSettings;
  readonly choices: SessionChoices;
  readonly onChange: (settings: SessionSettings) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const model = settings.model ?? t("chips.model.default");
  const effort = settings.effort === null ? null : t(`chips.effort.${settings.effort}`);
  const label = effort === null ? model : `${model}${t("list.separator")}${effort}`;
  const pickEffort = (picked: Effort | null) => {
    onChange({ ...settings, effort: picked });
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={t("chips.model")}
          className="h-control-sm max-w-menu-width min-w-0 gap-inline-gap rounded-pill px-padding-x text-label"
        >
          <CpuIcon aria-hidden />
          <span className="hidden truncate sm:inline">{label}</span>
          <span className="sr-only sm:hidden">{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-popover-width p-0">
        <Command filter={(value, search, keywords) => modelMatch(keywords?.[0] ?? value, search)}>
          {choices.models.length > SEARCH_ABOVE && (
            <CommandInput
              placeholder={t("seat.search")}
              className="[@media(pointer:coarse)]:text-body"
            />
          )}
          <CommandList>
            <CommandEmpty>{t("seat.none")}</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value={HOST_DEFAULT}
                keywords={[t("chips.model.default")]}
                onSelect={() => {
                  onChange({ ...settings, model: null });
                  setOpen(false);
                }}
              >
                {t("chips.model.default")}
                {settings.model === null && <CheckIcon aria-hidden className="ml-auto" />}
              </CommandItem>
            </CommandGroup>
            {byBackend(choices.models).map(([backend, models]) => (
              <CommandGroup key={backend} heading={backend}>
                {models.map((choice) => (
                  <CommandItem
                    key={choice.name}
                    value={`model:${choice.name}`}
                    keywords={[choice.name]}
                    onSelect={() => {
                      onChange({ ...settings, model: choice.name });
                      setOpen(false);
                    }}
                  >
                    <span className="flex min-w-0 flex-col">
                      <span>{choice.name}</span>
                      {choice.summary !== null && (
                        <span className="text-caption text-muted-foreground">{choice.summary}</span>
                      )}
                    </span>
                    {settings.model === choice.name && (
                      <CheckIcon aria-hidden className="ml-auto" />
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
        {choices.efforts.length > 0 && (
          <div
            role="radiogroup"
            aria-label={t("chips.effort")}
            className="flex flex-wrap gap-inline-gap border-t p-inset"
          >
            {[null, ...choices.efforts].map((choice) => (
              <Button
                key={choice ?? HOST_DEFAULT}
                role="radio"
                aria-checked={settings.effort === choice}
                variant="ghost"
                size="sm"
                className={cn(settings.effort === choice && "bg-surface-active")}
                onClick={() => {
                  pickEffort(choice);
                }}
              >
                {choice === null ? t("chips.effort.default") : t(`chips.effort.${choice}`)}
              </Button>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
