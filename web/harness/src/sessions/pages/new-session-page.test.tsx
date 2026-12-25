import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoutes, type Setting } from "../../../test/render-routes";
import { ApiError } from "../../wire";
import { drafts } from "../model/draft-store";
import { sessionsRoutes } from "../routes";

const start = (setting?: Setting) =>
  renderRoutes([...sessionsRoutes.filter(({ path }) => path === "sessions/new"), { path: "*", element: <p>The conversation</p> }], "/sessions/new?workspace=handbook", {
    ...setting,
    config: {
      useWorkspaces: () => [{ id: "handbook", name: "Handbook" }],
      useSessionStart: (workspace) => ({
        title: `What about ${workspace ?? "nothing"}?`,
        suggestions: [{ group: "Pages", text: "Which pages are out of date?" }],
      }),
    },
  });

describe("the start of a session", () => {
  it("opens the session in its workspace with the first message, which names it", async () => {
    const { user, sent, router } = start();
    expect(await screen.findByRole("heading", { name: "What about handbook?" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: /Which pages are out of date/ }));
    await user.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => {
      expect(sent("harness/session/prompt")).toMatchObject({ text: "Which pages are out of date?" });
    });
    expect(sent("harness/session/open")).toMatchObject({ title: "Which pages are out of date?", workspace: "handbook" });
    await waitFor(() => {
      expect(router.state.location.pathname).toMatch(/^\/sessions\/(?!new)/);
    });
  });

  it("keeps the message as the session's draft when it could not be sent", async () => {
    const error = new ApiError({ code: "session/busy", message: "busy" });
    const { user, router } = start({ refuse: { "harness/session/prompt": error } });
    await user.type(await screen.findByRole("textbox"), "Start here{Enter}");
    await waitFor(() => {
      expect(router.state.location.pathname).not.toBe("/sessions/new");
    });
    expect(drafts.load(router.state.location.pathname.replace("/sessions/", ""))).toBe("Start here");
  });
});
