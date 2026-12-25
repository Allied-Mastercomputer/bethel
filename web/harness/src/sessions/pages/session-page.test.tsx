import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoutes } from "../../../test/render-routes";
import { sessionsRoutes } from "../routes";

const open = (path = "/sessions/s1") => renderRoutes([{ path: "/", children: sessionsRoutes }], path);

describe("a conversation", () => {
  it("shows the person's words, the tools the agent used and the files it changed", async () => {
    open();
    // the first test loads the page's own chunk
    expect(await screen.findByText("Make the start of section 12 tighter.", {}, { timeout: 5000 })).toBeVisible();
    expect(screen.getByRole("button", { name: /section\s*12/ })).toBeVisible();
    expect(screen.getByText("Files changed: 1")).toBeVisible();
  });

  it("puts what the agent waits for in the composer's place, and takes one answer", async () => {
    const { user, sent } = open();
    const card = await screen.findByRole("region", { name: "Allow change?" });
    expect(screen.queryByRole("combobox", { name: /Ask|Steer/ })).not.toBeInTheDocument();
    await user.click(within(card).getByRole("button", { name: "Allow once" }));
    expect(sent("harness/session/approve")).toMatchObject({ allow: true, scope: "once" });
    expect(within(card).getByRole("button", { name: "Deny" })).toBeDisabled();
  });

  it("denies with Escape", async () => {
    const { user, sent } = open();
    await screen.findByRole("region", { name: "Allow change?" });
    await user.keyboard("{Escape}");
    expect(sent("harness/session/approve")).toMatchObject({ allow: false });
  });

  it("puts a request off and brings it back", async () => {
    const { user } = open();
    const card = await screen.findByRole("region", { name: "Allow change?" });
    await user.click(within(card).getByRole("button", { name: "Close for now" }));
    expect(screen.queryByRole("region", { name: "Allow change?" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /waiting for you/ }));
    expect(screen.getByRole("region", { name: "Allow change?" })).toBeVisible();
  });

  it("sends a queued prompt now", async () => {
    const { user, sent } = open();
    const queue = await screen.findByRole("region", { name: "Queued" });
    await user.click(within(queue).getByRole("button", { name: /Actions for/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Send now as a steer" }));
    await waitFor(() => {
      expect(sent("harness/session/queue-send")).toBeDefined();
    });
  });
});
