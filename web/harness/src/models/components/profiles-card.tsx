import { Button } from "@allied/ui/button";
import { ErrorText } from "@allied/ui/error-text";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@allied/ui/select";
import { ProfileTable, SettingsLayerBadge, type ProfileRoute } from "@allied/ui/web/settings-parts";
import { SettingsRow } from "@allied/ui/web/workspace-shell";
import { useState } from "react";
import { QueryView } from "../../api/query-view";
import { useI18n } from "../../i18n/i18n-context";
import { SettingsCard } from "../../settings/settings-card";
import { aliasRoutes, type AliasRoute } from "../model/profile-routes";
import { useExplain, useModelCommands, useProfiles } from "../queries";
import { useSettingsEdit } from "../use-settings-edit";
import { NewProfile } from "./new-profile";
import { RouteChecks } from "./route-checks";

const NONE = "—";

/** The profile in use: where each alias goes in it, which profile a caller gets, and what the host found. */
export function ProfilesCard() {
  const { t } = useI18n();
  const edit = useSettingsEdit();
  const profiles = useProfiles(edit.workspace);
  const explain = useExplain(undefined, edit.workspace, true).data;
  const { useProfile } = useModelCommands();
  const [adding, setAdding] = useState(false);
  const [explained, setExplained] = useState(false);

  const tableRow = ({ alias: { alias }, row, runs }: AliasRoute): ProfileRoute => {
    if (row === undefined) {
      return { alias, runner: NONE, model: NONE, fallbacks: [] };
    }
    const { first, fallback } = row.route;
    const model = first.model ?? runs?.model ?? t("models.model.none");
    return {
      alias,
      runner: first.runner,
      runsOn: runs?.on,
      model: first.effort
        ? `${model} · ${t("models.withEffort", { effort: t(`models.effort.${first.effort}`) })}`
        : model,
      modelFrom: runs?.modelFrom,
      fallbacks: fallback.map((target) => target.runner),
      layer: edit.layerName(row.layer),
    };
  };

  return (
    <SettingsCard title={t("models.profiles")} description={t("models.profiles.description")}>
      <QueryView query={profiles}>
        {(data) => (
          <div className="flex flex-col gap-section-gap">
            <div className="flex flex-col gap-row-gap">
              <SettingsRow label={t("models.profile")} description={t("models.profile.about")}>
                <Select
                  value={data.in_use}
                  disabled={edit.layer === undefined || useProfile.isPending}
                  onValueChange={(profile) => void edit.send((aim) => useProfile.run({ ...aim, profile }))}
                >
                  <SelectTrigger aria-label={t("models.profile")} className="w-column-label">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {data.profiles.map(({ name }) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </SettingsRow>
              {edit.failure !== undefined && !adding && <ErrorText role="alert">{edit.failure}</ErrorText>}
              <p className="text-copy-13 text-text-secondary">
                {t("models.because", { profile: data.in_use, why: data.because })}
              </p>
              <ProfileTable
                label={t("models.profile.routes", { profile: data.in_use })}
                columns={{
                  alias: t("models.alias"),
                  runner: t("models.runner"),
                  runsOn: t("models.runsOn"),
                  model: t("models.model"),
                  fallbacks: t("models.then"),
                  layer: t("models.setIn"),
                }}
                routes={aliasRoutes(
                  data.aliases,
                  data.profiles.find(({ name }) => name === data.in_use),
                  explain,
                ).map(tableRow)}
              />
            </div>
            {data.callers.length > 0 && (
              <section className="flex flex-col gap-row-gap">
                <h3 className="text-label-13 text-text-primary">{t("models.callers")}</h3>
                <p className="text-copy-13 text-text-secondary">{t("models.callers.about")}</p>
                {data.callers.map(({ caller, profile, layer }) => (
                  <SettingsRow key={caller} label={caller}>
                    <span className="flex items-center gap-row-gap">
                      <span className="font-mono text-label-13-mono text-text-primary">{profile}</span>
                      <SettingsLayerBadge>{edit.layerName(layer)}</SettingsLayerBadge>
                    </span>
                  </SettingsRow>
                ))}
              </section>
            )}
            {explain && <RouteChecks explain={explain} />}
            <div className="flex flex-wrap gap-row-gap">
              <Button
                variant="secondary"
                size="sm"
                disabled={edit.layer === undefined}
                onClick={() => {
                  setAdding(true);
                }}
              >
                {t("models.profile.add")}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-expanded={explained}
                disabled={explain === undefined}
                onClick={() => {
                  setExplained(!explained);
                }}
              >
                {t("models.explain")}
              </Button>
            </div>
            {explained && explain && (
              <ul aria-label={t("models.explain")} className="flex flex-col gap-inline-gap font-mono text-label-12-mono text-text-secondary">
                {explain.rows.map(({ alias, fallback, runner, route_from: route, model_from: model }) => (
                  <li key={`${alias}/${String(fallback)}`}>
                    {t("models.explain.row", { alias, runner, route, model })}
                  </li>
                ))}
              </ul>
            )}
            {adding && (
              <NewProfile
                profiles={data}
                onClose={() => {
                  setAdding(false);
                }}
              />
            )}
          </div>
        )}
      </QueryView>
    </SettingsCard>
  );
}