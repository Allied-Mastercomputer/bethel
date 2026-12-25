import { useEffect, useRef } from "react";
import { useI18n } from "../../i18n/i18n-context";
import { AppearanceCard } from "../components/appearance-card";
import { ShortcutsCard } from "../components/shortcuts-card";
import { SettingsPage } from "../settings-page";

/** The settings of the app itself on one page; `part` is the one its address leads to. */
export function AppPage({ part }: { readonly part: "appearance" | "shortcuts" }) {
  const { t } = useI18n();
  const shortcuts = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (part === "shortcuts") {
      shortcuts.current?.scrollIntoView({ block: "center" });
    }
  }, [part]);
  return (
    <SettingsPage title={t("settings.app")} description={t("settings.app.description")}>
      <AppearanceCard />
      <div ref={shortcuts}>
        <ShortcutsCard />
      </div>
    </SettingsPage>
  );
}
