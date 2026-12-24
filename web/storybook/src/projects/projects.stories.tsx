import type { Meta, StoryObj } from "@storybook/react-vite";
import { AppFrame } from "@allied/harness-web/frame/app-frame";
import { projectsRoutes } from "@allied/harness-web/projects/routes";
import type { RouteObject } from "react-router";
import { StagedRoutes } from "../mock/stage";

const meta: Meta = { title: "Projects/Projects" };
export default meta;

const routes: RouteObject[] = [{ path: "/", Component: AppFrame, children: [...projectsRoutes] }];

const at = (path: string): StoryObj => ({ render: () => <StagedRoutes routes={routes} path={path} /> });

/** A pinned project, one not trusted yet, and one whose folder is gone. */
export const List = at("/projects");

/** What a project's files start, before trusting it. */
export const Trust = at("/projects/a1b0c6e9a4f4e1b8c2d7a9e0f1b2c3d4/trust");
