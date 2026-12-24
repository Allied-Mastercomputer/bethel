import type { HarnessMessages } from "./messages";
import { core } from "./vi/core";
import { frame } from "./vi/frame";
import { models } from "./vi/models";
import { projects } from "./vi/projects";
import { settings } from "./vi/settings";
import { sessions } from "./vi/sessions";
import { transcript } from "./vi/transcript";
import { composer } from "./vi/composer";
import { chips } from "./vi/chips";
import { palette } from "./vi/palette";

/** The harness's Vietnamese messages, part by part as in English. */
export const vi = {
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
} as const satisfies HarnessMessages;
