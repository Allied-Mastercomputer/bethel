import type { SettingLayer, SettingRow } from "../../../wire";

/**
 * The layer a change of a setting goes to, among those that may hold it and can be written: `home`, where the app keeps
 * what a person sets for a workspace, unless a later layer holds the setting now, since that one would win. Without a
 * home that may hold it, the layer that holds it now, else the first.
 */
export function targetLayer(
  setting: Pick<SettingRow, "layer" | "layers" | "writable">,
  layers: readonly SettingLayer[],
  home: string | undefined,
): SettingLayer | undefined {
  if (!setting.writable) {
    return undefined;
  }
  const open = layers.filter(({ id, writable }) => writable && setting.layers.includes(id));
  const at = (id: string | null | undefined) => layers.findIndex((layer) => layer.id === id);
  const now = open.find(({ id }) => id === setting.layer);
  const own = open.find(({ id }) => id === home);
  if (own !== undefined) {
    return now !== undefined && at(now.id) > at(own.id) ? now : own;
  }
  return now ?? open[0];
}
