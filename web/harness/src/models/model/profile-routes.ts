import type { ModelAlias, ModelExplain, ModelProfile, ModelRouteRow } from "../../wire";

/** One alias of a profile with where it goes: the route a layer set, and what it comes to when it runs. */
export interface AliasRoute {
  readonly alias: ModelAlias;
  /** The route; none for an alias the profile leaves out. */
  readonly row: ModelRouteRow | undefined;
  /** What the first runner of the route runs in the end; none until the host has explained it. */
  readonly runs: { readonly on: string; readonly model: string; readonly modelFrom: string } | undefined;
}

/** Every alias of the harness with its route in `profile`, in the harness's order. */
export function aliasRoutes(
  aliases: readonly ModelAlias[],
  profile: ModelProfile | undefined,
  explain: ModelExplain | undefined,
): readonly AliasRoute[] {
  return aliases.map((alias) => {
    const told = explain?.rows.find((row) => row.alias === alias.alias && row.fallback === 0);
    return {
      alias,
      row: profile?.routes.find((route) => route.alias === alias.alias),
      runs: told && { on: told.runs_on, model: told.model, modelFrom: told.model_from },
    };
  });
}
