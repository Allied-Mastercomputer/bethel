import { TopBar, TopShell } from "@allied/ui/app-shell";
import { IconButton } from "@allied/ui/icon-button";
import { SearchIcon, SettingsIcon } from "lucide-react";
import { useState } from "react";
import { Outlet, useNavigate } from "react-router";
import { useHarness } from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";
import { useHotkey } from "../lib/keybindings";
import { CommandPalette } from "./command-palette";
import { ConnectionBadge } from "./connection-badge";

const noStatus = () => null;

/** The frame of the pages before a workspace: the app's brand, what it is doing, the search and the settings. */
export function TopFrame() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { brand, useAppStatus = noStatus } = useHarness();
  const status = useAppStatus();
  const [searching, setSearching] = useState(false);
  useHotkey("settings", () => void navigate("/settings"));
  return (
    <div className="h-dvh">
      <TopShell
        header={
          <TopBar brand={brand}>
            <ConnectionBadge />
            {status}
            <IconButton
              size="icon-sm"
              label={t("palette.open")}
              onClick={() => {
                setSearching(true);
              }}
            >
              <SearchIcon aria-hidden />
            </IconButton>
            <IconButton size="icon-sm" label={t("settings.title")} onClick={() => void navigate("/settings")}>
              <SettingsIcon aria-hidden />
            </IconButton>
          </TopBar>
        }
      >
        <Outlet />
      </TopShell>
      <CommandPalette open={searching} onOpenChange={setSearching} />
    </div>
  );
}
