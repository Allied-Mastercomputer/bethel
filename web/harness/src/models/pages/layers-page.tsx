import { SettingsLayers } from "@allied/ui/settings-parts";
import { useSearchParams } from "react-router";
import { QueryView } from "../../api/query-view";
import { useI18n } from "../../i18n/i18n-context";
import { SettingsCard } from "../../settings/settings-card";
import { SettingsPage } from "../../settings/settings-page";
import { useLayers } from "../queries";

/** Where the model settings are kept: every layer, lowest first, with its file. */
export function LayersPage() {
  const { t } = useI18n();
  const [search] = useSearchParams();
  const layers = useLayers(search.get("workspace") ?? undefined);
  return (
    <SettingsPage title={t("models.layers")} description={t("models.layers.description")}>
      <SettingsCard title={t("models.layers.order")} description={t("models.layers.order.description")}>
        <QueryView query={layers}>
          {(rows) => (
            <SettingsLayers
              layers={rows.map((layer) => ({
                id: layer.id,
                name: layer.title,
                // a layer without a file says what it is instead; a file's note is something to know about it
                place: layer.path ?? layer.note ?? t("models.layers.builtIn"),
                note: layer.path === null ? undefined : (layer.note ?? undefined),
              }))}
            />
          )}
        </QueryView>
      </SettingsCard>
    </SettingsPage>
  );
}
