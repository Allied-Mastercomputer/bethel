import { Note } from "@allied/ui/note";
import { Page, PageHeader } from "@allied/ui/page";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@allied/ui/select";
import { Skeleton } from "@allied/ui/skeleton";
import { ErrorText } from "@allied/ui/error-text";
import { useContext, useState } from "react";
import { useSearchParams } from "react-router";
import { useApiErrorMessage } from "../api/api-error";
import { ConfirmContext } from "../confirm/confirm-context";
import { useI18n } from "../i18n/i18n-context";
import { ApiError, type ModelAlias, type ModelLayer, type RunnerRow } from "../wire";
import { ExplainSection } from "./explain-section";
import { ProfileDialog } from "./profile-dialog";
import { ProfileSection } from "./profile-section";
import { useExplain, useLayers, useModelCommands, useProfiles, useRunnerKinds, useRunners } from "./queries";
import { RouteDialog } from "./route-dialog";
import { RunnerDialog } from "./runner-dialog";
import { RunnerSection } from "./runner-section";

/** What is being edited. */
type Editing =
  | { readonly kind: "runner"; readonly runner: RunnerRow | undefined }
  | { readonly kind: "profile" }
  | { readonly kind: "route"; readonly alias: ModelAlias };

/**
 * The model settings: the layer changes go to, the runners, the profiles, and why each alias runs where it does.
 * `workspace` in the address shows a workspace's settings, with its own layers on top.
 */
export function ModelsPage() {
  const { t } = useI18n();
  const [search, setSearch] = useSearchParams();
  const workspace = search.get("workspace") ?? undefined;
  const message = useSettingsError();
  const ask = useContext(ConfirmContext);
  const layers = useLayers(workspace);
  const kinds = useRunnerKinds();
  const runners = useRunners(workspace);
  const profiles = useProfiles(workspace);
  const shown = search.get("profile") ?? profiles.data?.in_use;
  // a profile just named is in no file until its first route is saved
  const known = profiles.data?.profiles.some((profile) => profile.name === shown) ?? false;
  const explain = useExplain(shown === profiles.data?.in_use ? undefined : shown, workspace, known);
  const commands = useModelCommands();
  const [picked, setPicked] = useState<string | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const writable = layers.data?.filter((layer) => layer.writable) ?? [];
  const layer = writable.find((l) => l.id === picked) ?? writable[0];
  const layerName = (id: string) => layers.data?.find((l) => l.id === id)?.title ?? id;
  const saving = Object.values(commands).some((command) => command.isPending);

  /** Sends a change to the layer picked and closes what asked for it, or says why it was not written. */
  const send = async (change: (aim: Aim) => Promise<unknown>) => {
    if (layer === undefined) {
      return;
    }
    setFailure(null);
    try {
      await change({
        layer: layer.id,
        revision: layer.revision,
        ...(workspace === undefined ? {} : { workspace }),
      });
      setEditing(null);
    } catch (error) {
      setFailure(message(error));
      if (error instanceof ApiError && error.code === "settings/stale") {
        // the change is made again on what the file says now
        await Promise.all([layers.refetch(), runners.refetch(), profiles.refetch(), explain.refetch()]);
      }
    }
  };
  const show = (profile: string | null) => {
    setSearch(
      (current) => {
        const next = new URLSearchParams(current);
        if (profile === null) {
          next.delete("profile");
        } else {
          next.set("profile", profile);
        }
        return next;
      },
      { replace: true },
    );
  };
  const open = (next: Editing) => {
    setFailure(null);
    setEditing(next);
  };
  const error = [layers, kinds, runners, profiles, explain].find((query) => query.isError)?.error;

  return (
    <Page width="chat">
      <PageHeader title={t("models.title")} description={t("models.description")}>
        {layer !== undefined && (
          <div className="flex flex-wrap items-center gap-row-gap pt-inset text-copy-13 text-text-secondary">
            <span id="models-layer">{t("models.layer")}</span>
            <Select value={layer.id} onValueChange={setPicked}>
              <SelectTrigger size="sm" aria-labelledby="models-layer">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {writable.map((l) => (
                  <SelectItem key={l.id} value={l.id} description={l.path}>
                    {l.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </PageHeader>
      {(layers.data ?? []).filter((l) => l.path !== null && l.note !== null).map((l) => (
        <LayerNote key={l.id} layer={l} />
      ))}
      {error != null && <ErrorText>{message(error)}</ErrorText>}
      {failure !== null && editing === null && <ErrorText>{failure}</ErrorText>}
      {runners.isPending || profiles.isPending ? (
        <Skeleton className="h-placeholder-height" />
      ) : (
        <>
          {runners.isSuccess && (
            <RunnerSection
              runners={runners.data}
              layer={layer?.id}
              layerName={layerName}
              workspace={workspace}
              onAdd={() => {
                open({ kind: "runner", runner: undefined });
              }}
              onEdit={(runner) => {
                open({ kind: "runner", runner });
              }}
              onRemove={(runner) => void remove(runner)}
            />
          )}
          {profiles.isSuccess && shown !== undefined && (
            <ProfileSection
              profiles={profiles.data}
              shown={shown}
              layer={layer?.id}
              layerName={layerName}
              onShow={show}
              onAdd={() => {
                open({ kind: "profile" });
              }}
              onRemove={() => void removeProfile(shown)}
              onUse={() => void send((aim) => commands.useProfile.run({ ...aim, profile: shown }))}
              onEdit={(alias) => {
                open({ kind: "route", alias });
              }}
              onReset={(alias) =>
                void send((aim) => commands.removeRoute.run({ ...aim, profile: shown, alias: alias.alias }))
              }
            />
          )}
          {explain.isSuccess && <ExplainSection explain={explain.data} aliases={profiles.data?.aliases ?? []} />}
        </>
      )}
      {editing?.kind === "runner" && layer !== undefined && kinds.isSuccess && (
        <RunnerDialog
          runner={editing.runner}
          kinds={kinds.data}
          aliases={profiles.data?.aliases ?? []}
          taken={(runners.data ?? []).map((runner) => runner.id)}
          layer={layer.title}
          file={layer.path ?? layer.title}
          saving={saving}
          error={failure ?? undefined}
          onSave={(runner, change) => void send((aim) => commands.setRunner.run({ ...aim, runner, change }))}
          onClose={() => {
            setEditing(null);
          }}
        />
      )}
      {editing?.kind === "profile" && (
        <ProfileDialog
          taken={(profiles.data?.profiles ?? []).map((profile) => profile.name)}
          onName={(name) => {
            show(name);
            setEditing(null);
          }}
          onClose={() => {
            setEditing(null);
          }}
        />
      )}
      {editing?.kind === "route" && layer !== undefined && shown !== undefined && (
        <RouteDialog
          alias={editing.alias}
          route={routeOf(editing.alias)}
          runners={runners.data ?? []}
          layer={layer.title}
          saving={saving}
          error={failure ?? undefined}
          onSave={(route) =>
            void send((aim) =>
              commands.setRoute.run({ ...aim, profile: shown, alias: editing.alias.alias, route }),
            )
          }
          onClose={() => {
            setEditing(null);
          }}
        />
      )}
    </Page>
  );

  function routeOf(alias: ModelAlias) {
    const routes = profiles.data?.profiles.find((profile) => profile.name === shown)?.routes;
    return routes?.find((row) => row.alias === alias.alias)?.route;
  }

  /** Asks whether everything the layer says about `name` may go. */
  async function agrees(name: string): Promise<boolean> {
    const yes = await ask?.({
      title: t("models.remove.title", { name }),
      description: t("models.remove.description", { layer: layer?.title ?? "" }),
      action: t("models.remove"),
      destructive: true,
    });
    return yes === true;
  }

  async function remove(runner: RunnerRow) {
    if (await agrees(runner.id)) {
      await send((aim) => commands.removeRunner.run({ ...aim, runner: runner.id }));
    }
  }

  async function removeProfile(profile: string) {
    if (await agrees(profile)) {
      await send(async (aim) => {
        await commands.removeProfile.run({ ...aim, profile });
        show(null);
      });
    }
  }
}

/** Which file a change goes to, as this page read it. */
interface Aim {
  readonly layer: string;
  readonly revision: string;
  readonly workspace?: string;
}

/** What a layer's file wants the person to know. */
function LayerNote({ layer }: { readonly layer: ModelLayer }) {
  return (
    <Note variant="warning" label={layer.title}>
      {layer.note}
    </Note>
  );
}

/** The text of an error; what the host refused is told in its own words, which name the setting. */
function useSettingsError(): (error: unknown) => string {
  const message = useApiErrorMessage();
  return (error) =>
    error instanceof ApiError && error.code === "settings/refused" ? error.message : message(error);
}
