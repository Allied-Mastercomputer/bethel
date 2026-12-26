import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useApi } from "../api/api-context";
import { keys } from "../api/keys";
import { useCommand } from "../api/use-command";
import { useI18n } from "../i18n/i18n-context";

/** The projects this machine knows, the pinned first, then the most recently opened; every page of them. */
export function useProjects() {
  const { client } = useApi();
  return useInfiniteQuery({
    queryKey: keys.project.list(),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => client.harness.project.list(pageParam === null ? {} : { cursor: pageParam }),
    getNextPageParam: (page) => page.next ?? null,
    select: (data) => data.pages.flatMap((page) => page.items),
  });
}

/** What trusting a project allows, as its files are now. */
export function useTrustReview(project: string) {
  const { client } = useApi();
  return useQuery({
    queryKey: keys.project.review(project),
    queryFn: () => client.harness.project.trustReview({ project }),
  });
}

/** Trust decides which settings a project has, so what was read of them and of the models is read again with it. */
const everything = () => [keys.project.all(), keys.model.all(), keys.settings.all()];
const lists = () => [keys.project.list()];

/** The commands on projects; whoever sends one shows its failure. */
export function useProjectCommands() {
  return {
    open: useCommand("harness/project/open", { invalidates: lists, showsFailure: true }),
    rekey: useCommand("harness/project/rekey", { invalidates: lists, showsFailure: true }),
    pin: useCommand("harness/project/pin", { invalidates: lists, showsFailure: true }),
    archive: useCommand("harness/project/archive", { invalidates: lists, showsFailure: true }),
    forget: useCommand("harness/project/forget", { invalidates: lists, showsFailure: true }),
    forgetMissing: useCommand("harness/project/forget-missing", { invalidates: lists, showsFailure: true }),
    untrust: useCommand("harness/project/untrust", { invalidates: everything, showsFailure: true }),
  };
}

/** Trusts a project on the review the person read, after they agree. */
export function useTrustProject(name: string) {
  const { t } = useI18n();
  return useCommand("harness/project/trust", {
    invalidates: everything,
    showsFailure: true,
    confirm: () => ({
      title: t("projects.trust.title", { name }),
      description: t("projects.trust.confirm"),
      action: t("projects.trust.action"),
    }),
  });
}
