import { Button } from "@allied/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@allied/ui/web/popover";
import { WorkspaceMenu } from "@allied/ui/web/workspace-menu";
import { WorkspaceSwitch } from "@allied/ui/web/workspace-shell";
import { useState } from "react";
import type { WorkspaceSwitchInfo } from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";
import { useHotkey } from "../lib/keybindings";

/**
 * The sidebar's top row: the open workspace, which opens the list of workspaces in place (also by its key) or, for an
 * app without a list, runs what the app gives.
 */
export function WorkspaceSwitcher({
  workspace,
  onNavigate,
}: {
  readonly workspace: WorkspaceSwitchInfo;
  /** Runs after a workspace or an action is picked (the drawer closes). */
  readonly onNavigate?: (() => void) | undefined;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const { menu, title, detail, mark, onSelect } = workspace;
  useHotkey("switchWorkspace", () => {
    if (menu === undefined) {
      onSelect?.();
    } else {
      setOpen(!open);
    }
  });
  const row = { title, detail, label: t("sidebar.switchWorkspace") };
  if (menu === undefined) {
    return (
      <WorkspaceSwitch
        {...row}
        onClick={() => {
          onNavigate?.();
          onSelect?.();
        }}
      >
        {mark}
      </WorkspaceSwitch>
    );
  }
  const pick = (action: (() => void) | undefined) => () => {
    setOpen(false);
    onNavigate?.();
    action?.();
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <WorkspaceSwitch {...row}>{mark}</WorkspaceSwitch>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto border-0 bg-transparent p-0 shadow-none">
        <WorkspaceMenu
          searchPlaceholder={menu.searchPlaceholder}
          emptyLabel={menu.emptyLabel}
          groups={menu.groups.map((group) => ({
            ...group,
            entries: group.entries.map((entry) => ({ ...entry, onSelect: pick(entry.onSelect) })),
          }))}
        >
          {menu.actions.map((action) => (
            <Button key={action.label} variant="ghost" size="sm" className="justify-start" onClick={pick(action.onSelect)}>
              <action.icon aria-hidden />
              {action.label}
            </Button>
          ))}
        </WorkspaceMenu>
      </PopoverContent>
    </Popover>
  );
}