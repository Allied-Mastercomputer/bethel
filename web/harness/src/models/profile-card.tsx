import { Badge } from "@allied/ui/badge";
import { Button } from "@allied/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@allied/ui/select";
import { ProfileTable, type ProfileRoute } from "@allied/ui/settings-parts";
import { useI18n } from "../i18n/i18n-context";
import { SettingsCard } from "../settings/settings-card";
import type { ModelAlias, ModelExplain, ModelProfiles } from "../wire";
import { aliasRoutes, type AliasRoute } from "./model/profile-routes";

const NONE = "—";

/** The routes of one profile, alias by alias, and what can be done to the profile. */
export function ProfileCard({
  profiles,
  shown,
  explain,
  layer,
  layerName,
  onShow,
  onAdd,
  onUse,
  onRemove,
  onEdit,
  onReset,
}: {
  readonly profiles: ModelProfiles;
  /** The profile shown. */
  readonly shown: string;
  /** What its routes come to, once the host has told. */
  readonly explain: ModelExplain | undefined;
  /** The layer changes go to; none when nothing can be written. */
  readonly layer: string | undefined;
  /** A layer's name for people. */
  readonly layerName: (id: string) => string;
  readonly onShow: (profile: string) => void;
  readonly onAdd: () => void;
  readonly onUse: () => void;
  readonly onRemove: () => void;
  readonly onEdit: (alias: ModelAlias) => void;
  readonly onReset: (alias: ModelAlias) => void;
}) {
  const { t } = useI18n();
  const profile = profiles.profiles.find(({ name }) => name === shown);
  const names = profiles.profiles.map(({ name }) => name);
  const callers = profiles.callers.filter((caller) => caller.profile === shown).map(({ caller }) => caller);
  const inUse = shown === profiles.in_use;
  const why = inUse
    ? t("models.because", { why: profiles.because })
    : callers.length > 0
      ? t("models.calledBy", { callers: callers.join(", ") })
      : t("models.notInUse");

  const actions = ({ alias, row }: AliasRoute) => (
    <>
      {row !== undefined && row.layer === layer && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            onReset(alias);
          }}
        >
          {t("models.reset")}
        </Button>
      )}
      <Button
        variant="ghost"
        size="sm"
        disabled={layer === undefined}
        aria-label={t("models.route.edit", { alias: alias.title })}
        onClick={() => {
          onEdit(alias);
        }}
      >
        {t("models.edit")}
      </Button>
    </>
  );

  const tableRow = (route: AliasRoute): ProfileRoute => {
    const { alias, row, runs } = route;
    if (row === undefined) {
      const about = t(alias.optional ? "models.route.off" : "models.route.none");
      return { alias: alias.title, about, runner: NONE, model: NONE, fallbacks: [], actions: actions(route) };
    }
    const { first, fallback } = row.route;
    const model = first.model ?? runs?.model ?? t("models.model.none");
    const effort = first.effort && t("models.withEffort", { effort: t(`models.effort.${first.effort}`) });
    return {
      alias: alias.title,
      about: alias.about,
      runner: first.runner,
      runsOn: runs?.on,
      model: effort === undefined ? model : `${model} · ${effort}`,
      modelFrom: runs?.modelFrom,
      fallbacks: fallback.map((target) => target.runner),
      layer: layerName(row.layer),
      actions: actions(route),
    };
  };

  return (
    <SettingsCard
      title={t("models.profile")}
      description={why}
      action={
        <>
          {inUse && <Badge variant="success">{t("models.inUse")}</Badge>}
          <Select value={shown} onValueChange={onShow}>
            <SelectTrigger size="sm" aria-label={t("models.profile")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(names.includes(shown) ? names : [...names, shown]).map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </>
      }
    >
      <ProfileTable
        label={t("models.profile.routes", { profile: shown })}
        columns={{
          alias: t("models.why.alias"),
          runner: t("models.runner"),
          model: t("models.model"),
          fallbacks: t("models.then"),
          layer: t("models.setIn"),
          actions: t("models.actions"),
        }}
        routes={aliasRoutes(profiles.aliases, profile, explain).map(tableRow)}
      />
      <div className="flex flex-wrap gap-row-gap pt-section-gap">
        <Button variant="outline" size="sm" disabled={layer === undefined} onClick={onAdd}>
          {t("models.profile.add")}
        </Button>
        {!inUse && (
          <Button variant="outline" size="sm" disabled={layer === undefined || profile === undefined} onClick={onUse}>
            {t("models.use")}
          </Button>
        )}
        {!inUse && profile?.routes.some((route) => route.layer === layer) === true && (
          <Button variant="ghost" size="sm" onClick={onRemove}>
            {t("models.remove")}
          </Button>
        )}
      </div>
    </SettingsCard>
  );
}
