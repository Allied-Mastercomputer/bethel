import {
  ApiError as WireApiError,
  createClient as createWireClient,
  openMux as openWireMux,
  type Client as WireClient,
  type Mux as WireMux,
  type MuxOptions,
} from "@allied/remote";
import type { WireError } from "./gen/WireError.ts";
import type { AppErrorCode, AppKinds, AppMethods, AppStreams } from "./register";

export type * from "./gen/index.ts";
export type { FollowHandlers, MuxOptions, MuxSocket, MuxStatus, Subscription } from "@allied/remote";
export { newRequestId, TRANSPORT_FAILED } from "@allied/remote";

/** The API's unary methods, by name. */
export type Methods = AppMethods;
/** The API's streams, by name. */
export type Streams = AppStreams;
/** A unary method's name. */
export type MethodName = keyof Methods & string;
/** What a method takes. */
export type Params<M extends MethodName> = Methods[M]["params"];
/** What a method returns. */
export type Result<M extends MethodName> = Methods[M]["result"];
/** A stream's name. */
export type StreamName = keyof Streams & string;
/** The kind and risk of every method, as the API's generated `METHODS` lists them. */
export type MethodKinds = AppKinds;
/** The API's error codes. */
export type ApiErrorCode = AppErrorCode;

/** A call or a stream that ended with a wire error: one of the API's codes or the transport's. */
export type ApiError = WireApiError<ApiErrorCode>;
/** The constructor of {@link ApiError}; `instanceof ApiError` holds for every error the client throws. */
export const ApiError: new (error: WireError, options?: ErrorOptions) => ApiError = WireApiError;

/** A typed client of the API. */
export type Client = WireClient<Methods>;
/** One connection carrying the API's streams. */
export type Mux = WireMux<Streams>;

/** A client of the API whose methods `kinds` lists. */
export function createClient(kinds: MethodKinds, baseUrl: string): Client {
  return createWireClient<Methods>(kinds as { readonly [M in MethodName]: unknown }, { baseUrl });
}

/** Connects to the API's multiplexer at `url`. */
export function openMux(url: string, options: MuxOptions = {}): Mux {
  return openWireMux<Streams>(url, options);
}
