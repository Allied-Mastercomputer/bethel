import type { Meta, StoryObj } from "@storybook/react-vite";
import { ConnectionBadge } from "@allied/harness-web/frame/connection-badge";
import { Stage } from "../mock/stage";

const meta: Meta = { title: "Frame/ConnectionBadge", parameters: { layout: "padded" } };
export default meta;

/** Every connection state. */
export const States: StoryObj = {
  render: () => (
    <div className="flex gap-row-gap">
      {(["connecting", "open", "reconnecting", "closed"] as const).map((status) => (
        <Stage key={status} status={status} toaster={false}>
          <ConnectionBadge />
        </Stage>
      ))}
    </div>
  ),
};
