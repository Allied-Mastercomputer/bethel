import type { RouteObject } from "react-router";

/** The sessions list, which is the home page, and one session. */
export const sessionsRoutes: RouteObject[] = [
  {
    index: true,
    lazy: async () => ({ Component: (await import("./pages/sessions-page")).SessionsPage }),
  },
  {
    path: "sessions/:id",
    lazy: async () => ({ Component: (await import("./pages/session-page")).SessionPage }),
  },
];
