import type { Meta, StoryObj } from "@storybook/react-vite";
import { AppFrame } from "@allied/harness-web/frame/app-frame";
import { modelsRoutes } from "@allied/harness-web/models/routes";
import { settingsRoutes } from "@allied/harness-web/settings/routes";
import type { RouteObject } from "react-router";
import { StagedRoutes } from "../mock/stage";

const meta: Meta = { title: "Settings/Settings" };
export default meta;

const routes: RouteObject[] = [{ path: "/", Component: AppFrame, children: settingsRoutes(modelsRoutes) }];

const at = (path: string): StoryObj => ({ render: () => <StagedRoutes routes={routes} path={path} /> });

/** The theme, the mode, the density and the language, under the settings' own sidebar. */
export const Appearance = at("/settings/appearance");

/** The size of long text and what a conversation shows. */
export const Conversation = at("/settings/conversation");

/** The keys that work everywhere. */
export const Shortcuts = at("/settings/shortcuts");

/** The files the model settings are kept in. */
export const Layers = at("/settings/models/layers");

/** Two runners, one without its key. */
export const Runners = at("/settings/models/runners");

/** The profile in use, and which setting decided each route. */
export const Profiles = at("/settings/models/profiles");

/** The profile another harness's calls use. */
export const OtherProfile = at("/settings/models/profiles?profile=called");
