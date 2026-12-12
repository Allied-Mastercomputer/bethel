import { harnessVite } from "@allied/web-config/vite";
import { defineConfig } from "vite";

/** The build of the stories: the shared Vite preset. */
export default defineConfig(harnessVite({ root: import.meta.dirname }));
