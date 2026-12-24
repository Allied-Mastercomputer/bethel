import type { Meta, StoryObj } from "@storybook/react-vite";
import { AppFrame } from "@allied/harness-web/frame/app-frame";
import { sessionsRoutes } from "@allied/harness-web/sessions/routes";
import type { RouteObject } from "react-router";
import { StagedRoutes } from "../mock/stage";

const meta: Meta = { title: "Frame/AppFrame" };
export default meta;

const routes: RouteObject[] = [{ path: "/", Component: AppFrame, children: sessionsRoutes }];

/** The shell on the sessions list. */
export const Sessions: StoryObj = { render: () => <StagedRoutes routes={routes} path="/sessions" /> };

/** The shell on one session: the transcript and the composer, replaying the fixture's run. */
export const Session: StoryObj = { render: () => <StagedRoutes routes={routes} path="/sessions/s2" /> };

/** The start of a new session. */
export const NewSession: StoryObj = {
  render: () => <StagedRoutes routes={routes} path="/sessions/new?workspace=handbook" />,
};

/** The shell while the host is unreachable. */
export const Offline: StoryObj = { render: () => <StagedRoutes routes={routes} path="/sessions" status="closed" /> };
