import { Navigate, type RouteObject } from "react-router";
import type { FrameRouteHandle } from "../frame/frame-sidebar";
import type { LazySettingsSection } from "./section";
import { SettingsSidebar } from "./settings-sidebar";

const handle: FrameRouteHandle = { sidebar: SettingsSidebar };

const app: LazySettingsSection = {
  paths: ["appearance", "shortcuts"],
  load: async () => (await import("./app-section")).appSection,
};

/**
 * The settings, one page under a sidebar of its own: the app's section, then `more` (the harness's `modelsSection`,
 * the app's own). Every card has an address; `useSettingsGroups` lists them in the sidebar.
 */
export const settingsRoutes = (more: readonly LazySettingsSection[] = []): RouteObject[] => {
  const all = [app, ...more];
  return [
    {
      path: "settings",
      handle,
      children: [
        { index: true, element: <Navigate to="/settings/appearance" replace /> },
        ...all
          .flatMap(({ paths }) => paths)
          .map((path) => ({
            path,
            lazy: async () => {
              const [{ SettingsPage }, sections] = await Promise.all([
                import("./pages/settings-page"),
                Promise.all(all.map(({ load }) => load())),
              ]);
              return { element: <SettingsPage part={path} sections={sections} /> };
            },
          })),
      ],
    },
  ];
};
