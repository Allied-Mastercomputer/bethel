import { newRequestId, type MethodName, type Params, type Result } from "../wire";
import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useContext, useRef } from "react";
import { ConfirmContext, type ConfirmRequest } from "../confirm/confirm-context";
import { useApi } from "./api-context";
import { isDestructive, needsConfirm, type NeedsConfirm } from "./confirm-policy";

/** The methods that are commands: they carry a `request_id`. */
export type CommandName = {
  [M in MethodName]: Params<M> extends { request_id: string } ? M : never;
}[MethodName];

/** What a command takes from its caller; the hook adds the `request_id`. */
export type CommandParams<M extends CommandName> = Omit<Params<M>, "request_id">;

/** The text of a command's confirm dialog; whether yes loses work follows from the command's risk. */
export type ConfirmText = Omit<ConfirmRequest, "destructive">;

interface Sent<M extends CommandName> {
  readonly params: CommandParams<M>;
  readonly requestId: string;
}

interface BaseOptions<M extends CommandName> {
  /** The queries the command changed, refetched once it succeeds. */
  readonly invalidates?: (params: CommandParams<M>, result: Result<M>) => readonly QueryKey[];
  /** The caller shows a failure itself, so no toast repeats it. */
  readonly showsFailure?: boolean;
}

/**
 * What to do around a command. A command that spends tokens or loses work must say what its confirm dialog asks;
 * the others cannot.
 */
export type CommandOptions<M extends CommandName> = BaseOptions<M> &
  (NeedsConfirm<M> extends true
    ? { readonly confirm: (params: CommandParams<M>) => ConfirmText }
    : { readonly confirm?: never });

type OptionsArg<M extends CommandName> =
  NeedsConfirm<M> extends true ? [options: CommandOptions<M>] : [options?: CommandOptions<M>];

/**
 * A command as a mutation. `run` asks first when the command needs it, then sends it with a fresh `request_id` and
 * resolves undefined when the reader said no; `retry` sends the last one again with the same `request_id`, so the
 * host applies it at most once.
 */
export function useCommand<M extends CommandName>(method: M, ...[options]: OptionsArg<M>) {
  const { client, kinds } = useApi();
  const ask = useContext(ConfirmContext);
  const queryClient = useQueryClient();
  const { invalidates, showsFailure = false, confirm } = (options ?? {}) as BaseOptions<M> & {
    readonly confirm?: (params: CommandParams<M>) => ConfirmText;
  };
  const mutation = useMutation<Result<M>, Error, Sent<M>>({
    meta: { showsFailure },
    mutationFn: ({ params, requestId }) =>
      client.call(method, { ...params, request_id: requestId } as Params<M>),
    onSuccess: async (result, { params }) => {
      await Promise.all(
        (invalidates?.(params, result) ?? []).map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
    },
  });
  const last = useRef<Sent<M> | null>(null);
  const { mutateAsync } = mutation;
  return {
    ...mutation,
    run: async (params: CommandParams<M>): Promise<Result<M> | undefined> => {
      if (needsConfirm(kinds, method)) {
        if (ask === null || confirm === undefined) {
          throw new Error(`${method} needs a confirm dialog.`);
        }
        const yes = await ask({ ...confirm(params), destructive: isDestructive(kinds, method) });
        if (!yes) {
          return undefined;
        }
      }
      last.current = { params, requestId: newRequestId() };
      return mutateAsync(last.current);
    },
    retry: () =>
      last.current ? mutateAsync(last.current) : Promise.reject(new Error("Nothing to retry.")),
  };
}
