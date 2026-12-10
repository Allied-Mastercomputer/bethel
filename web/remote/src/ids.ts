/** A fresh random id for a call, a command or a stream; it works outside secure contexts too. */
export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** The `request_id` of a new command. Make it once per command and send the same one when retrying it. */
export function newRequestId(): string {
  return newId();
}

/** The camel-case form of a kebab-case name, as the client's namespaces and methods are named. */
export type CamelCase<S extends string> = S extends `${infer Head}-${infer Tail}`
  ? `${Head}${Capitalize<CamelCase<Tail>>}`
  : S;

/** `name` in camel case. */
export function camelCase(name: string): string {
  return name.replace(/-([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());
}
