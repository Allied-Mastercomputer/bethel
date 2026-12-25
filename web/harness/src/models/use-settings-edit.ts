import { useState } from "react";
import { useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useApiErrorMessage } from "../api/api-error";
import { keys } from "../api/keys";
import { ApiError, type ModelLayer } from "../wire";
import { useLayers } from "./queries";

/** Which file a change goes to, as this page read it. */
export interface Aim {
  readonly layer: string;
  readonly revision: string;
  readonly workspace?: string;
}

/** How a page of the model settings changes them: the layer it writes, sending a change to it, and what came of it. */
export interface SettingsEdit {
  /** The workspace whose settings show, from the address; the harness's own without one. */
  readonly workspace: string | undefined;
  /** The layer changes go to; none when nothing can be written. */
  readonly layer: ModelLayer | undefined;
  /** A layer's name for people. */
  readonly layerName: (id: string) => string;
  /** Sends a change to that layer; whether it was written. */
  readonly send: (change: (aim: Aim) => Promise<unknown>) => Promise<boolean>;
  /** Why the last change was not written. */
  readonly failure: string | undefined;
  readonly clearFailure: () => void;
}

/** The text of an error; what the host refused is told in its own words, which name the setting. */
export function useSettingsError(): (error: unknown) => string {
  const message = useApiErrorMessage();
  return (error) =>
    error instanceof ApiError && error.code === "settings/refused" ? error.message : message(error);
}

export function useSettingsEdit(): SettingsEdit {
  const [search] = useSearchParams();
  const workspace = search.get("workspace") ?? undefined;
  const client = useQueryClient();
  const message = useSettingsError();
  const layers = useLayers(workspace);
  const [failure, setFailure] = useState<string | undefined>();
  const layer = layers.data?.find(({ writable }) => writable);
  return {
    workspace,
    layer,
    layerName: (id) => layers.data?.find((candidate) => candidate.id === id)?.title ?? id,
    failure,
    clearFailure: () => {
      setFailure(undefined);
    },
    send: async (change) => {
      if (layer === undefined) {
        return false;
      }
      setFailure(undefined);
      try {
        await change({
          layer: layer.id,
          revision: layer.revision,
          ...(workspace === undefined ? {} : { workspace }),
        });
        return true;
      } catch (error) {
        setFailure(message(error));
        if (error instanceof ApiError && error.code === "settings/stale") {
          // the change is made again on what the file says now
          await client.invalidateQueries({ queryKey: keys.model.all() });
        }
        return false;
      }
    },
  };
}