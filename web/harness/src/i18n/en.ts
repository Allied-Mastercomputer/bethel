import { core } from "./en/core";
import { frame } from "./en/frame";
import { sessions } from "./en/sessions";
import { transcript } from "./en/transcript";
import { composer } from "./en/composer";
import { chips } from "./en/chips";
import { palette } from "./en/palette";

/** The harness's English messages; an app spreads them into its own table and may override any of them. */
export const en = {
  ...core,
  ...frame,
  ...sessions,
  ...transcript,
  ...composer,
  ...chips,
  ...palette,
} as const;
