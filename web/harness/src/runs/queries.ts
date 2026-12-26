import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useApi } from "../api/api-context";
import { keys } from "../api/keys";
import { useCommand } from "../api/use-command";
import { useFollow } from "../api/use-follow";
import { useI18n } from "../i18n/i18n-context";
import { foldRun } from "./model/run";

/** The latest runs of a workspace, the newest first. */
export function useRuns(workspace: string) {
  const { client } = useApi();
  return useQuery({
    queryKey: keys.run.list(workspace),
    queryFn: () => client.harness.run.list({ workspace }),
    select: ({ items }) => items,
  });
}

/** One run of a workspace as it goes, or the newest without `run`; null where there is none. */
export function useRun(workspace: string, run: string | undefined) {
  const { items, status, error } = useFollow("harness/run/follow", {
    workspace,
    ...(run === undefined ? {} : { run }),
  });
  return { run: useMemo(() => foldRun(items), [items]), status, error };
}

/** Stops a run, after the person agrees. */
export function useCancelRun() {
  const { t } = useI18n();
  return useCommand("harness/run/cancel", {
    invalidates: () => [keys.run.all()],
    confirm: () => ({
      title: t("runs.stop.title"),
      description: t("runs.stop.about"),
      action: t("runs.stop"),
    }),
  });
}
