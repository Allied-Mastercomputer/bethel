import { core } from "./en/core";
import { frame } from "./en/frame";
import { models } from "./en/models";
import { projects } from "./en/projects";
import { settings } from "./en/settings";
import { sessions } from "./en/sessions";
import { transcript } from "./en/transcript";
import { composer } from "./en/composer";
import { chips } from "./en/chips";
import { palette } from "./en/palette";
import { runs } from "./en/runs";

/** The harness's English messages; an app spreads them into its own table and may override any of them. */
export const en = {
  ...core,
  ...frame,
  ...models,
  ...projects,
  ...settings,
  ...sessions,
  ...transcript,
  ...composer,
  ...chips,
  ...palette,
  ...runs,
} as const;
