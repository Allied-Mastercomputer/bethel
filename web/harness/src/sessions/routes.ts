import type { RouteObject } from "react-router";

/** The start of a new session, and one session; the sidebar lists them all. */
export const sessionsRoutes: RouteObject[] = [
  {
    path: "sessions/new",
    lazy: async () => ({ Component: (await import("./pages/new-session-page")).NewSessionPage }),
  },
  {
    path: "sessions/:id",
    lazy: async () => ({ Component: (await import("./pages/session-page")).SessionPage }),
  },
];
