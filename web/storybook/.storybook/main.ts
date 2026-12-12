import { fileURLToPath } from "node:url";
import { harnessStorybook } from "@allied/web-config/storybook";

/** The shared Storybook preset; the dev server may read the linked web packages beside this one. */
export default harnessStorybook({ allow: [fileURLToPath(new URL("../..", import.meta.url))] });
