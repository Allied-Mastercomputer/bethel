import type { RouteObject } from "react-router";

/** The projects of this machine, and trusting one. */
export const projectsRoutes: readonly RouteObject[] = [
  {
    path: "projects",
    lazy: async () => ({ Component: (await import("./pages/projects-page")).ProjectsPage }),
  },
  {
    path: "projects/:project/trust",
    lazy: async () => ({ Component: (await import("./pages/trust-page")).TrustPage }),
  },
];
