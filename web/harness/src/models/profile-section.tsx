import { Badge } from "@allied/ui/badge";
import { Button } from "@allied/ui/button";
import { Entity, EntityList } from "@allied/ui/entity";
import { SectionHeader } from "@allied/ui/section-header";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@allied/ui/select";
import { useI18n } from "../i18n/i18n-context";
import type { ModelAlias, ModelProfiles, ModelTarget } from "../wire";

/** The routes of one profile, alias by alias. */
export function ProfileSection({
  profiles,
  shown,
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
  const routes = profiles.profiles.find((profile) => profile.name === shown)?.routes ?? [];
  const names = profiles.profiles.map((profile) => profile.name);
  const callers = profiles.callers.filter((caller) => caller.profile === shown).map((caller) => caller.caller);
  const words = (target: ModelTarget) =>
    [target.runner, target.model, target.effort && t("models.withEffort", { effort: t(`models.effort.${target.effort}`) })]
      .filter((word) => word !== undefined)
      .join(" · ");
  return (
    <section aria-labelledby="models-profile" className="flex flex-col gap-inset">
      <SectionHeader id="models-profile" title={t("models.profile")}>
        <div className="flex flex-wrap items-center justify-end gap-row-gap">
          {shown === profiles.in_use ? (
            <Badge variant="success">{t("models.inUse")}</Badge>
          ) : (
            <>
              {routes.some((route) => route.layer === layer) && (
                <Button variant="ghost" size="sm" onClick={onRemove}>
                  {t("models.remove")}
                </Button>
              )}
              <Button variant="outline" size="sm" disabled={layer === undefined || routes.length === 0} onClick={onUse}>
                {t("models.use")}
              </Button>
            </>
          )}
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
          <Button variant="outline" size="sm" disabled={layer === undefined} onClick={onAdd}>
            {t("models.profile.add")}
          </Button>
        </div>
      </SectionHeader>
      <p className="text-copy-13 text-text-secondary">
        {shown === profiles.in_use
          ? t("models.because", { why: profiles.because })
          : callers.length > 0
            ? t("models.calledBy", { callers: callers.join(", ") })
            : t("models.notInUse")}
      </p>
      <EntityList>
        {profiles.aliases.map((alias) => {
          const row = routes.find((route) => route.alias === alias.alias);
          return (
            <Entity
              key={alias.alias}
              title={alias.title}
              description={
                row === undefined
                  ? t(alias.optional ? "models.route.off" : "models.route.none")
                  : [row.route.first, ...row.route.fallback].map(words).join(" → ")
              }
              trailing={
                <>
                  {row !== undefined && <Badge variant="outline">{layerName(row.layer)}</Badge>}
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
              }
            />
          );
        })}
      </EntityList>
    </section>
  );
}
