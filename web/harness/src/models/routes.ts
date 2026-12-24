import type { RouteObject } from "react-router";

/** The model settings, one page of an app's settings. */
export const modelsRoutes: RouteObject[] = [
  {
    path: "settings/models",
    lazy: async () => ({ Component: (await import("./models-page")).ModelsPage }),
  },
];
