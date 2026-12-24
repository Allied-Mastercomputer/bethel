import type { ModelErrorCode } from "./gen/ModelErrorCode.ts";
import type { ProjectErrorCode } from "./gen/ProjectErrorCode.ts";
import type { SessionErrorCode } from "./gen/SessionErrorCode.ts";
import type { METHODS, Methods, Streams } from "./gen/methods.ts";
import type { en } from "./i18n/en";

/**
 * What an app tells the harness about itself, by declaration merging, so the harness's hooks are typed by the app's
 * whole API and message table:
 *
 * ```ts
 * declare module "@allied/harness-web/register" {
 *   interface Register {
 *     methods: Methods; // the API's generated method table
 *     kinds: typeof METHODS; // its kinds and risks
 *     streams: Streams;
 *     errorCode: ApiErrorCode;
 *     messages: typeof en; // the app's English messages, the harness's included
 *   }
 * }
 * ```
 *
 * Each part left out is the harness's own: the session, model and project methods, their error codes and the harness's messages.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- filled by the app's declaration merging
export interface Register {}

type Declared<K extends string, Default> = Register extends { readonly [P in K]: infer T } ? T : Default;

/** The API's unary methods. */
export type AppMethods = Declared<"methods", Methods>;
/** The kind and risk of every method. */
export type AppKinds = Declared<"kinds", typeof METHODS>;
/** The API's streams. */
export type AppStreams = Declared<"streams", Streams>;
/** The API's error codes. */
export type AppErrorCode = Declared<"errorCode", SessionErrorCode | ModelErrorCode | ProjectErrorCode>;
/** The app's English message table; its keys are the message keys. */
export type AppMessages = Declared<"messages", typeof en>;
