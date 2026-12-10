import type { WireError } from "./gen/WireError.ts";

/** The code of a failure on the client's side: the host could not be reached or answered outside the protocol. */
export const TRANSPORT_FAILED = "transport/failed";

/**
 * A call or a stream that ended with a wire error. `code` is one of the API's codes (`C`) or
 * {@link TRANSPORT_FAILED}.
 */
export class ApiError<C extends string = string> extends Error {
  readonly code: string;
  readonly details: unknown;

  constructor(error: WireError, options?: ErrorOptions) {
    super(error.message, options);
    this.name = "ApiError";
    this.code = error.code;
    this.details = error.details;
  }

  /** Whether this error has `code`. */
  is(code: C | typeof TRANSPORT_FAILED): boolean {
    return this.code === code;
  }
}

/** An {@link ApiError} for a failure of the transport. */
export function transportError(message: string, cause?: unknown): ApiError {
  return new ApiError({ code: TRANSPORT_FAILED, message }, cause === undefined ? undefined : { cause });
}
