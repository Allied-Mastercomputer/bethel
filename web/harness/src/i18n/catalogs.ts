import { en } from "./en";
import type { Language } from "./messages";
import { vi } from "./vi";

/** The harness's own message tables, by language; an app spreads each into its own. */
export const harnessCatalogs = { en, vi } as const satisfies Readonly<Record<Language, unknown>>;
