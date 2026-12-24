import { Navigate, type RouteObject } from "react-router";
import type { FrameRouteHandle } from "../frame/frame-sidebar";
import { SettingsSidebar } from "./settings-sidebar";

const handle: FrameRouteHandle = { sidebar: SettingsSidebar };

/**
 * The settings, under their own sidebar: the app's pages, then `pages`, whose paths are relative to `/settings` (the
 * harness's `modelsRoutes`, the app's own). `useSettingsGroups` lists them in the sidebar.
 */
export const settingsRoutes = (pages: readonly RouteObject[] = []): RouteObject[] => [
  {
    path: "settings",
    handle,
    children: [
      { index: true, element: <Navigate to="/settings/appearance" replace /> },
      {
        path: "appearance",
        lazy: async () => ({ Component: (await import("./pages/appearance-page")).AppearancePage }),
      },
      {
        path: "conversation",
        lazy: async () => ({ Component: (await import("./pages/conversation-page")).ConversationPage }),
      },
      {
        path: "shortcuts",
        lazy: async () => ({ Component: (await import("./pages/shortcuts-page")).ShortcutsPage }),
      },
      ...pages,
    ],
  },
];
