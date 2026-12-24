import type { Meta, StoryObj } from "@storybook/react-vite";
import { AppFrame } from "@allied/harness-web/frame/app-frame";
import { modelsRoutes } from "@allied/harness-web/models/routes";
import type { RouteObject } from "react-router";
import { StagedRoutes } from "../mock/stage";

const meta: Meta = { title: "Models/ModelsPage" };
export default meta;

const routes: RouteObject[] = [{ path: "/", Component: AppFrame, children: modelsRoutes }];

/** The model settings: two runners, one without its key, and the routes of the profile in use. */
export const Settings: StoryObj = { render: () => <StagedRoutes routes={routes} path="/settings/models" /> };

/** The same settings on a profile that another harness's calls use. */
export const OtherProfile: StoryObj = {
  render: () => <StagedRoutes routes={routes} path="/settings/models?profile=called" />,
};
