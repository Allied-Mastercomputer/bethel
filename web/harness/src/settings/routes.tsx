import { Navigate, type RouteObject } from "react-router";
import type { FrameRouteHandle } from "../frame/frame-sidebar";
import { SettingsSidebar } from "./settings-sidebar";

const handle: FrameRouteHandle = { sidebar: SettingsSidebar };

/** An address of the app's own page, at one of its parts. */
const appPart = (part: "appearance" | "shortcuts"): RouteObject => ({
  path: part,
  lazy: async () => {
    const { AppPage } = await import("./pages/app-page");
    return { element: <AppPage key={part} part={part} /> };
  },
});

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
      appPart("appearance"),
      appPart("shortcuts"),
      ...pages,
    ],
  },
];
