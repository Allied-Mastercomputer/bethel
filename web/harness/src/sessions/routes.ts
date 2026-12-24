import type { RouteObject } from "react-router";

/** The sessions list, the start of a new one, and one session; the app has a home page of its own. */
export const sessionsRoutes: RouteObject[] = [
  {
    path: "sessions",
    lazy: async () => ({ Component: (await import("./pages/sessions-page")).SessionsPage }),
  },
  {
    path: "sessions/new",
    lazy: async () => ({ Component: (await import("./pages/new-session-page")).NewSessionPage }),
  },
  {
    path: "sessions/:id",
    lazy: async () => ({ Component: (await import("./pages/session-page")).SessionPage }),
  },
];
