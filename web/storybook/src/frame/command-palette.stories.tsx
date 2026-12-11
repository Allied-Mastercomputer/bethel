import type { Meta, StoryObj } from "@storybook/react-vite";
import { CommandPalette } from "@allied/harness-web/frame/command-palette";
import { StagedRoutes } from "../mock/stage";

const meta: Meta = { title: "Frame/CommandPalette" };
export default meta;

/** The palette open over a page: pages, sessions and actions. */
export const Open: StoryObj = {
  render: () => (
    <StagedRoutes routes={[{ path: "/", element: <CommandPalette open onOpenChange={() => {}} /> }]} path="/" />
  ),
};
