import type { RouteObject } from "react-router";

/** The model settings' pages, for `settingsRoutes`. */
export const modelsRoutes: readonly RouteObject[] = [
  {
    path: "models/layers",
    lazy: async () => ({ Component: (await import("./pages/layers-page")).LayersPage }),
  },
  {
    path: "models/runners",
    lazy: async () => ({ Component: (await import("./pages/runners-page")).RunnersPage }),
  },
  {
    path: "models/profiles",
    lazy: async () => ({ Component: (await import("./pages/profiles-page")).ProfilesPage }),
  },
];
