let prefix = "harness";

/**
 * Sets the prefix of every key the harness keeps in local storage (`<prefix>.layout`, `<prefix>.prefs`, …); an app
 * sets it once, before its first render.
 */
export function setStoragePrefix(next: string): void {
  prefix = next;
}

/** The local storage key of `name` under the app's prefix. */
export function storageKey(name: string): string {
  return `${prefix}.${name}`;
}
