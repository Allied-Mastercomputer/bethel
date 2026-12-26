import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useApi } from "../api/api-context";
import { keys } from "../api/keys";
import type { Params, Result } from "../wire";

type Method = "harness/search/query";
/** What a search finds, as the app's API names it. */
export type SearchKind = NonNullable<Params<Method>["kinds"]>[number];
/** One thing found. */
export type SearchHit = Result<Method>["groups"][number]["hits"][number];

/**
 * What the host finds in a workspace for what is typed, kind by kind; with nothing typed, what it offers first. While
 * the next answer is on its way the last one stays, as `isPlaceholderData` tells.
 */
export function useSearch(workspace: string | null, typed: string, kinds: readonly SearchKind[]) {
  const { client } = useApi();
  const query = typed.trim();
  return useQuery({
    queryKey: keys.search.query(workspace ?? "", query, kinds),
    queryFn: () => client.harness.search.query({ workspace: workspace ?? "", query, kinds: [...kinds] }),
    enabled: workspace !== null,
    placeholderData: keepPreviousData,
    select: ({ groups }) => groups,
  });
}
