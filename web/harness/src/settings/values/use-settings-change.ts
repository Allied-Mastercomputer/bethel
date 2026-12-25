import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { keys } from "../../api/keys";
import { useHarness } from "../../harness/harness-context";
import { useSettingsError } from "../../models/use-settings-edit";
import { ApiError, type SettingLayer, type SettingRow, type SettingsView, type SettingValue } from "../../wire";
import { targetLayer } from "./model/target";
import { useSetSettings } from "./queries";

/** Changing the settings of one card: where each change goes, sending it, and why the last one was refused. */
export interface SettingsChange {
  readonly isPending: boolean;
  readonly failure: string | undefined;
  readonly layerName: (id: string) => string;
  /** The layer a change of the setting goes to; none when it can only be changed in its file. */
  readonly target: (setting: SettingRow) => SettingLayer | undefined;
  /** Sets settings that belong together, each to a value or, with null, back to the layer below. */
  readonly set: (settings: readonly SettingRow[], values: readonly (SettingValue | null)[]) => void;
  /** Hands settings back to the layer below the one that holds them. */
  readonly reset: (settings: readonly SettingRow[]) => void;
}

export function useSettingsChange(view: SettingsView, workspace: string | undefined): SettingsChange {
  const { settingsHome } = useHarness();
  const client = useQueryClient();
  const message = useSettingsError();
  const command = useSetSettings();
  const [failure, setFailure] = useState<string | undefined>();
  const target = (setting: SettingRow) =>
    targetLayer(setting, view.layers, workspace === undefined ? undefined : settingsHome);
  const send = async (layer: SettingLayer, changes: { key: string; value: SettingValue | null }[]) => {
    setFailure(undefined);
    try {
      await command.run({
        layer: layer.id,
        revision: layer.revision,
        changes,
        ...(workspace === undefined ? {} : { workspace }),
      });
    } catch (error) {
      setFailure(message(error));
      if (error instanceof ApiError && error.code === "settings/stale") {
        // the change is made again on what the file says now
        await client.invalidateQueries({ queryKey: keys.settings.all() });
      }
    }
  };
  return {
    isPending: command.isPending,
    failure,
    layerName: (id) => view.layers.find((layer) => layer.id === id)?.title ?? id,
    target,
    set: (settings, values) => {
      const layer = settings[0] && target(settings[0]);
      if (layer !== undefined) {
        void send(
          layer,
          settings.map(({ key }, index) => ({ key, value: values[index] ?? null })),
        );
      }
    },
    reset: (settings) => {
      const layer = view.layers.find(({ id }) => id === settings.find((setting) => setting.layer !== null)?.layer);
      if (layer !== undefined) {
        void send(
          layer,
          settings.filter((setting) => setting.layer === layer.id).map(({ key }) => ({ key, value: null })),
        );
      }
    },
  };
}
