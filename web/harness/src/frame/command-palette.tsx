import { useNavigate } from "react-router";
import { useSessionActions } from "../sessions/index";
import { useI18n } from "../i18n/i18n-context";
import { formatBinding, useHotkey } from "../lib/keybindings";
import type { PaletteAction } from "../lib/palette-action";
import { CommandDialog } from "@allied/ui/web/command-dialog";
import {
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@allied/ui/web/command";
import { useHarness } from "../harness/harness-context";

/** The command palette: the pages, the sessions' actions, then the app's, filtered as the reader types. */
export function CommandPalette({
  open,
  onOpenChange: setOpen,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { useNav, paletteActions = [] } = useHarness();
  const nav = useNav();
  useHotkey("palette", () => {
    setOpen(!open);
  });
  const pages: PaletteAction[] = nav.items.map((item) => ({
    id: `page:${item.to}`,
    group: t("palette.pages"),
    label: t(item.label),
    run: () => void navigate(item.to),
  }));
  const actions = [
    ...pages,
    ...useSessionActions(),
    ...paletteActions.flatMap((useActions) => useActions()),
  ];
  const groups = new Map<string, PaletteAction[]>();
  for (const action of actions) {
    groups.set(action.group, [...(groups.get(action.group) ?? []), action]);
  }
  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title={t("palette.title")}
      closeLabel={t("overlay.close")}
    >
      <CommandInput placeholder={t("palette.placeholder")} />
      <CommandList>
        <CommandEmpty>{t("palette.empty")}</CommandEmpty>
        {[...groups.entries()].map(([heading, items]) => (
          <CommandGroup key={heading} heading={heading}>
            {items.map((action) => (
              <CommandItem
                key={action.id}
                value={action.id}
                keywords={[action.label, ...(action.keywords ?? [])]}
                onSelect={() => {
                  setOpen(false);
                  action.run();
                }}
              >
                {action.label}
                {action.binding && (
                  <CommandShortcut>{formatBinding(action.binding)}</CommandShortcut>
                )}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
}