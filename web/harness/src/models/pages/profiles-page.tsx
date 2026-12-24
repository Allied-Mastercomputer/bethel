import { ErrorText } from "@allied/ui/error-text";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { QueryView } from "../../api/query-view";
import { useI18n } from "../../i18n/i18n-context";
import { SettingsPage } from "../../settings/settings-page";
import type { ModelAlias } from "../../wire";
import { ExplainCard } from "../explain-card";
import { LayerSelect } from "../layer-select";
import { ProfileCard } from "../profile-card";
import { ProfileDialog } from "../profile-dialog";
import { useExplain, useModelCommands, useProfiles, useRunners } from "../queries";
import { RouteDialog } from "../route-dialog";
import { useSettingsEdit } from "../use-settings-edit";

/** What is being edited: a new profile's name, or where an alias goes. */
type Editing = { readonly kind: "profile" } | { readonly kind: "route"; readonly alias: ModelAlias };

/**
 * The profiles: where each kind of work goes in one of them, and which setting decided it. `profile` in the address
 * names the one shown; the profile in use without it.
 */
export function ProfilesPage() {
  const { t } = useI18n();
  const edit = useSettingsEdit();
  const [search, setSearch] = useSearchParams();
  const profiles = useProfiles(edit.workspace);
  const runners = useRunners(edit.workspace);
  const shown = search.get("profile") ?? profiles.data?.in_use;
  const profile = profiles.data?.profiles.find(({ name }) => name === shown);
  // a profile just named is in no file until its first route is saved, so there is nothing to explain yet
  const explain = useExplain(
    shown === profiles.data?.in_use ? undefined : shown,
    edit.workspace,
    profile !== undefined,
  );
  const commands = useModelCommands();
  const [editing, setEditing] = useState<Editing | null>(null);

  const show = (name: string | null) => {
    setSearch(
      (current) => {
        const next = new URLSearchParams(current);
        if (name === null) {
          next.delete("profile");
        } else {
          next.set("profile", name);
        }
        return next;
      },
      { replace: true },
    );
  };
  const open = (next: Editing) => {
    edit.clearFailure();
    setEditing(next);
  };
  const remove = async (name: string) => {
    if (
      (await edit.agreeToRemove(name)) &&
      (await edit.send((aim) => commands.removeProfile.run({ ...aim, profile: name })))
    ) {
      show(null);
    }
  };

  return (
    <SettingsPage title={t("models.profiles")} description={t("models.profiles.description")}>
      <LayerSelect edit={edit} />
      {edit.failure !== undefined && editing === null && <ErrorText>{edit.failure}</ErrorText>}
      <QueryView query={profiles}>
        {(data) => {
          const name = shown ?? data.in_use;
          return (
            <ProfileCard
              profiles={data}
              shown={name}
              explain={explain.data}
              layer={edit.layer?.id}
              layerName={edit.layerName}
              onShow={show}
              onAdd={() => {
                open({ kind: "profile" });
              }}
              onRemove={() => void remove(name)}
              onUse={() => void edit.send((aim) => commands.useProfile.run({ ...aim, profile: name }))}
              onEdit={(alias) => {
                open({ kind: "route", alias });
              }}
              onReset={({ alias }) => void edit.send((aim) => commands.removeRoute.run({ ...aim, profile: name, alias }))}
            />
          );
        }}
      </QueryView>
      {profile !== undefined && (
        <QueryView query={explain}>
          {(data) => <ExplainCard explain={data} aliases={profiles.data?.aliases ?? []} />}
        </QueryView>
      )}
      {editing?.kind === "profile" && (
        <ProfileDialog
          taken={(profiles.data?.profiles ?? []).map(({ name }) => name)}
          onName={(name) => {
            show(name);
            setEditing(null);
          }}
          onClose={() => {
            setEditing(null);
          }}
        />
      )}
      {editing?.kind === "route" && edit.layer !== undefined && shown !== undefined && (
        <RouteDialog
          alias={editing.alias}
          route={profile?.routes.find((row) => row.alias === editing.alias.alias)?.route}
          runners={runners.data ?? []}
          layer={edit.layer.title}
          saving={commands.setRoute.isPending}
          error={edit.failure}
          onSave={(route) => {
            const { alias } = editing.alias;
            void edit.send((aim) => commands.setRoute.run({ ...aim, profile: shown, alias, route })).then((written) => {
              if (written) {
                setEditing(null);
              }
            });
          }}
          onClose={() => {
            setEditing(null);
          }}
        />
      )}
    </SettingsPage>
  );
}
