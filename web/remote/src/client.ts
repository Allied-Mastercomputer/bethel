import { ApiError, transportError } from "./errors.ts";
import { camelCase, newId, type CamelCase } from "./ids.ts";
import type { Reply } from "./gen/Reply.ts";
import type { Request } from "./gen/Request.ts";

/** An API's unary methods by name, each with what it takes and what it returns (an API's generated `Methods`). */
export type MethodTable = { readonly [name: string]: { params: unknown; result: unknown } };

/** A unary method's name. */
export type MethodName<T extends MethodTable> = keyof T & string;
/** What a method takes. */
export type Params<T extends MethodTable, M extends MethodName<T>> = T[M]["params"];
/** What a method returns. */
export type Result<T extends MethodTable, M extends MethodName<T>> = T[M]["result"];

type NamespaceOf<M extends string> = M extends `${infer Namespace}/${string}` ? Namespace : never;
type MethodOf<M extends string> = M extends `${string}/${infer Method}` ? Method : never;

/** The methods of one namespace, by their camel-case names: `client.note.get(params)`. */
export type Namespace<T extends MethodTable, N extends string> = {
  readonly [M in Extract<MethodName<T>, `${N}/${string}`> as CamelCase<MethodOf<M>>]: (
    params: Params<T, M>,
  ) => Promise<Result<T, M>>;
};

/** A typed client of an API: one property per namespace, plus `call` by name. */
export type Client<T extends MethodTable> = {
  readonly [N in NamespaceOf<MethodName<T>> as CamelCase<N>]: Namespace<T, N>;
} & {
  /** Calls `method`; rejects with an {@link ApiError} on a wire error or a transport failure. */
  call<M extends MethodName<T>>(method: M, params: Params<T, M>): Promise<Result<T, M>>;
};

/** Where the API is and how to reach it. */
export interface ClientOptions {
  /** The URL the method paths are relative to, such as `/api` or `http://host:port/api`. */
  baseUrl: string;
  /** The `fetch` to use; the global one when absent. */
  fetch?: typeof fetch;
}

/**
 * A client of the API whose methods are the keys of `methods` (an API's generated `METHODS`, one entry per method
 * of `T`); it posts each call to `<baseUrl>/<namespace>/<method>`.
 */
export function createClient<T extends MethodTable>(
  methods: { readonly [M in MethodName<T>]: unknown },
  options: ClientOptions,
): Client<T> {
  const send = options.fetch ?? globalThis.fetch.bind(globalThis);
  const base = options.baseUrl.replace(/\/+$/, "");

  async function call<M extends MethodName<T>>(method: M, params: Params<T, M>): Promise<Result<T, M>> {
    const request: Request<Params<T, M>> = { rpc_id: newId(), args: params };
    let response: Response;
    try {
      response = await send(`${base}/${method}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(request),
      });
    } catch (cause) {
      throw transportError(`${method}: the host cannot be reached`, cause);
    }
    if (!response.ok) {
      throw transportError(`${method}: the host answered HTTP ${response.status}`);
    }
    const reply = (await response.json()) as Reply<Result<T, M>>;
    if (reply.rpc_id !== request.rpc_id) {
      throw transportError(`${method}: the reply is for another call`);
    }
    if ("error" in reply.result) {
      throw new ApiError(reply.result.error);
    }
    return reply.result.ok;
  }

  const namespaces: Record<string, Record<string, (params: never) => Promise<unknown>>> = {};
  for (const method of Object.keys(methods) as MethodName<T>[]) {
    const [namespace = "", name = ""] = method.split("/");
    (namespaces[camelCase(namespace)] ??= {})[camelCase(name)] = (params: Params<T, typeof method>) =>
      call(method, params);
  }
  return { ...namespaces, call } as Client<T>;
}
