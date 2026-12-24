import type { ComponentType } from "react";
import { useMatches } from "react-router";
import type { SidebarMode } from "./layout-store";

/** What the frame gives a sidebar that a route puts in place of the app's own. */
export interface FrameSidebarProps {
  readonly mode: SidebarMode;
  /** Runs after a link is followed (the drawer closes). */
  readonly onNavigate?: (() => void) | undefined;
  /** The collapse control; absent in the drawer. */
  readonly onToggle?: (() => void) | undefined;
}

/** A route's `handle` whose pages stand outside the workspace, with a sidebar of their own. */
export interface FrameRouteHandle {
  readonly sidebar: ComponentType<FrameSidebarProps>;
}

const hasSidebar = (handle: unknown): handle is FrameRouteHandle =>
  typeof handle === "object" && handle !== null && "sidebar" in handle;

/** The sidebar the open route brings; none on the workspace's own pages. */
export function useRouteSidebar(): ComponentType<FrameSidebarProps> | undefined {
  return useMatches()
    .map((match) => match.handle)
    .findLast(hasSidebar)?.sidebar;
}
