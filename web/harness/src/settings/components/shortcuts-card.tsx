import { Kbd } from "@allied/ui/web/kbd";
import { SettingsRow } from "@allied/ui/web/workspace-shell";
import { useHarness } from "../../harness/harness-context";
import { useI18n } from "../../i18n/i18n-context";
import { bindingKeys, keybindings, type KeybindingName } from "../../lib/keybindings";
import { SettingsCard } from "../settings-card";

const names = ["palette", "switchWorkspace", "newSession", "settings"] as const satisfies readonly KeybindingName[];

/** The keys that lead somewhere; a button with a key of its own names it in its tooltip. */
export function ShortcutsCard() {
  const { t } = useI18n();
  const { sessionWords } = useHarness();
  return (
    <SettingsCard title={t("settings.shortcuts.title")} description={t("settings.shortcuts.description")}>
      {names.map((name) => (
        <SettingsRow key={name} label={t(name === "newSession" ? (sessionWords?.start ?? "shortcut.newSession") : `shortcut.${name}`)}>
          <span className="flex shrink-0 items-center gap-inline-gap">
            {bindingKeys(keybindings[name]).map((key) => (
              <Kbd key={key}>{key}</Kbd>
            ))}
          </span>
        </SettingsRow>
      ))}
    </SettingsCard>
  );
}