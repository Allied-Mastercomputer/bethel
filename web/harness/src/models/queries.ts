import { useQuery } from "@tanstack/react-query";
import { useApi } from "../api/api-context";
import { keys } from "../api/keys";
import { useCommand } from "../api/use-command";
import { useI18n } from "../i18n/i18n-context";

/** The params of a query over `workspace`'s settings, or over the harness's own without one. */
const scoped = (workspace?: string) => (workspace === undefined ? {} : { workspace });

/** The layers the settings are read from, lowest first. */
export function useLayers(workspace?: string) {
  const { client } = useApi();
  return useQuery({
    queryKey: keys.model.layers(workspace),
    queryFn: () => client.harness.model.layers(scoped(workspace)),
  });
}

/** The kinds of runner the harness can make. */
export function useRunnerKinds() {
  const { client } = useApi();
  return useQuery({ queryKey: keys.model.kinds(), queryFn: () => client.harness.model.kinds({}) });
}

/** Every runner, with whether it can run now. */
export function useRunners(workspace?: string) {
  const { client } = useApi();
  return useQuery({
    queryKey: keys.model.runners(workspace),
    queryFn: () => client.harness.model.runners(scoped(workspace)),
  });
}

/** The profiles, the one in use and the aliases. */
export function useProfiles(workspace?: string) {
  const { client } = useApi();
  return useQuery({
    queryKey: keys.model.profiles(workspace),
    queryFn: () => client.harness.model.profiles(scoped(workspace)),
  });
}

/** Where every alias of `profile` runs in the end (of the profile in use without one); `enabled` off asks nothing. */
export function useExplain(profile: string | undefined, workspace: string | undefined, enabled: boolean) {
  const { client } = useApi();
  return useQuery({
    enabled,
    queryKey: keys.model.explain(profile, workspace),
    queryFn: () =>
      client.harness.model.explain({ ...scoped(workspace), ...(profile === undefined ? {} : { profile }) }),
  });
}

/** Any change may move every value on the page, so all of it is read again. */
const everything = () => [keys.model.all()];

/** The commands that change the settings. */
export function useModelCommands() {
  return {
    setRunner: useCommand("harness/model/set-runner", { invalidates: everything }),
    removeRunner: useCommand("harness/model/remove-runner", { invalidates: everything }),
    setRoute: useCommand("harness/model/set-route", { invalidates: everything }),
    removeRoute: useCommand("harness/model/remove-route", { invalidates: everything }),
    useProfile: useCommand("harness/model/use-profile", { invalidates: everything }),
    removeProfile: useCommand("harness/model/remove-profile", { invalidates: everything }),
  };
}

/** One short call through a runner, after the person agrees to spend its tokens. */
export function useTestRunner() {
  const { t } = useI18n();
  return useCommand("harness/model/test", {
    confirm: ({ runner }) => ({
      title: t("models.test.title", { runner }),
      description: t("models.test.description"),
      action: t("models.test.action"),
    }),
  });
}
