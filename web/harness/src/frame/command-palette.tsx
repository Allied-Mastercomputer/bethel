import { CornerDownLeftIcon, LayersIcon, PaletteIcon, PlusIcon, SettingsIcon } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { CommandDialog } from "@allied/ui/web/command-dialog";
import { CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@allied/ui/web/command";
import { Kbd } from "@allied/ui/web/kbd";
import { useHarness, type WorkspaceSwitchInfo } from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";
import { bindingKeys, keybindings, useHotkey } from "../lib/keybindings";
import type { PaletteAction } from "../lib/palette-action";
import { useSessionActions } from "../sessions/index";

const noWorkspace = () => null;

/** The workspaces one can switch to and what the list of them offers, as palette actions. */
function useWorkspaceActions(workspace: WorkspaceSwitchInfo | null): readonly PaletteAction[] {
  const { t } = useI18n();
  const list = workspace?.menu;
  if (list === undefined) {
    return [];
  }
  return [
    ...list.groups
      .flatMap(({ entries }) => entries)
      .filter(({ current }) => current !== true)
      .map((entry, index): PaletteAction => ({
        id: `workspace:${entry.id ?? entry.title}`,
        group: list.title,
        icon: LayersIcon,
        label: t("palette.switch", { name: entry.title }),
        meta: entry.detail,
        searchOnly: index >= 3,
        run: () => entry.onSelect?.(),
      })),
    ...list.actions.map(({ label, icon, onSelect }): PaletteAction => ({
      id: `workspaces:${label}`,
      group: list.title,
      icon,
      label,
      run: onSelect,
    })),
  ];
}

/** The command palette in its window; what it lists is asked for only while it is open. */
export function CommandPalette({
  open,
  onOpenChange,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  useHotkey("palette", () => {
    onOpenChange(!open);
  });
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title={t("palette.title")} closeLabel={t("overlay.close")}>
      <Palette
        onDone={() => {
          onOpenChange(false);
        }}
      />
    </CommandDialog>
  );
}

/**
 * What the palette lists: the conversations, what the app finds in the open workspace, the other workspaces, then
 * what can be done, filtered as the reader types.
 */
function Palette({ onDone }: { readonly onDone: () => void }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { paletteActions = [], palettePlaceholder, sessionWords, useWorkspaceSwitch = noWorkspace } = useHarness();
  const [query, setQuery] = useState("");
  const workspace = useWorkspaceSwitch();
  const act = (id: string, icon: PaletteAction["icon"], label: string, to: string): PaletteAction => ({
    id,
    group: t("palette.actions"),
    icon,
    label,
    run: () => void navigate(to),
  });
  const actions: readonly PaletteAction[] = [
    ...useSessionActions(workspace?.id),
    ...paletteActions.flatMap((useActions) => useActions()),
    ...useWorkspaceActions(workspace),
    {
      ...act("session:new", PlusIcon, t(sessionWords?.start ?? "sessions.new"), "/sessions/new"),
      binding: keybindings.newSession,
    },
    act("theme", PaletteIcon, t("palette.theme"), "/settings/appearance"),
    { ...act("settings", SettingsIcon, t("palette.settings"), "/settings"), binding: keybindings.settings },
  ];
  const shown = actions.filter(({ searchOnly }) => searchOnly !== true || query.trim() !== "");
  const groups = new Map<string, PaletteAction[]>();
  for (const action of shown) {
    groups.set(action.group, [...(groups.get(action.group) ?? []), action]);
  }
  return (
    <>
      <CommandInput
        placeholder={t(palettePlaceholder ?? "palette.placeholder")}
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>{t("palette.empty")}</CommandEmpty>
        {[...groups.entries()].map(([heading, items]) => (
          <CommandGroup key={heading} heading={heading}>
            {items.map(({ id, icon: Icon, label, meta, keywords = [], binding, run }) => (
              <CommandItem
                key={id}
                value={id}
                keywords={[label, ...keywords]}
                onSelect={() => {
                  onDone();
                  run();
                }}
              >
                <Icon aria-hidden />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                {meta !== undefined && (
                  <span className="shrink-0 font-mono text-label-12-mono text-text-secondary">{meta}</span>
                )}
                {binding !== undefined && (
                  <span className="flex shrink-0 gap-inline-gap">
                    {bindingKeys(binding).map((key) => (
                      <Kbd key={key}>{key}</Kbd>
                    ))}
                  </span>
                )}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
      <div className="flex items-center gap-section-gap border-t border-line-subtle bg-surface-sunken px-panel-padding py-inset text-label-12 text-text-secondary">
        <span className="flex items-center gap-inline-gap">
          <Kbd>
            <CornerDownLeftIcon aria-label={t("palette.enter")} className="size-icon-sm" />
          </Kbd>
          {t("palette.hint.open")}
        </span>
        <span className="flex items-center gap-inline-gap">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
          {t("palette.hint.move")}
        </span>
        <span className="ml-auto flex items-center gap-inline-gap">
          <Kbd>Esc</Kbd>
          {t("palette.hint.close")}
        </span>
      </div>
    </>
  );
}
