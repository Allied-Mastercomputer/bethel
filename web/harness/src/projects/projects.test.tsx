import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoutes, type Setting } from "../../test/render-routes";
import { ApiError } from "../wire";
import { projectsRoutes } from "./routes";

const HANDBOOK = "5d3b0c6e9a4f4e1b8c2d7a9e0f1b2c3d";
const NOTES = "a1b0c6e9a4f4e1b8c2d7a9e0f1b2c3d4";
const GONE = "0f1b2c3d5d3b0c6e9a4f4e1b8c2d7a9e";

const page = (path = "/projects", setting?: Setting) => {
  const { sent, ...rest } = renderRoutes(
    [...projectsRoutes, { path: "*", element: <p>Another page</p> }],
    path,
    setting,
  );
  return { ...rest, sent: (method: string) => sent(`harness/project/${method}`) };
};

/** Opens the dialog from the page's button and gives it a folder. */
async function openFolder(user: ReturnType<typeof page>["user"], path: string) {
  await user.click(await screen.findByRole("button", { name: "Open a folder" }));
  await user.type(screen.getByLabelText("Folder"), path);
  await user.click(screen.getByRole("button", { name: "Open" }));
}

describe("the projects", () => {
  it("lists them by what can be done, with the figures the app adds", async () => {
    const { user, router } = page("/projects", {
      config: { useProjectSummary: () => ({ id }) => (id === HANDBOOK ? { facts: ["12 pages"], to: "/handbook" } : undefined) },
    });
    const pinned = await screen.findByRole("list", { name: "Pinned" });
    expect(within(pinned).getByText("12 pages")).toBeVisible();
    const others = screen.getByRole("list", { name: "Other projects" });
    expect(within(others).getByText("Settings skipped until you trust it: 2")).toBeVisible();
    expect(screen.getByRole("list", { name: "Missing" })).toHaveTextContent("The folder is gone.");
    await user.click(within(pinned).getByRole("button", { name: "handbook" }));
    expect(router.state.location.pathname).toBe("/handbook");
  });

  it("asks before it forgets one", async () => {
    const { user, sent } = page();
    await user.click(await screen.findByRole("button", { name: "Actions for archive" }));
    await user.click(screen.getByRole("menuitem", { name: "Forget" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Forget archive?" });
    expect(sent("forget")).toBeUndefined();
    await user.click(within(dialog).getByRole("button", { name: "Forget" }));
    await waitFor(() => {
      expect(sent("forget")).toMatchObject({ project: GONE });
    });
  });

  it("points a missing project at its new folder, and names the project found there instead", async () => {
    const { user, sent } = page();
    await user.click(await screen.findByRole("button", { name: "Locate…" }));
    await user.type(screen.getByLabelText("Folder"), "/home/ada/handbook");
    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("is the project handbook, not archive");
    expect(sent("open")).toMatchObject({ expect: GONE });
  });

  it("offers a copy an id of its own, and shows what still leads out of its folder", async () => {
    const { user, sent } = page();
    await openFolder(user, "/home/ada/handbook-copy");
    expect(await screen.findByText(/a copy of the project at \/home\/ada\/handbook\./)).toBeVisible();
    expect(screen.getByText(/points to \/home\/ada\/shared/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Make it a project of its own" }));
    expect(await screen.findByText("handbook-copy is a project of its own now. It is not trusted.")).toBeVisible();
    expect(sent("rekey")).toMatchObject({ path: "/home/ada/handbook-copy" });
  });

  it("offers a new project for a folder that is none", async () => {
    const { user, router } = page("/projects", { config: { newProjectPath: "/new" } });
    await openFolder(user, "/home/ada/music");
    expect(await screen.findByRole("alert")).toHaveTextContent("is not a project");
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "New project" }));
    expect(router.state.location).toMatchObject({ pathname: "/new", search: "?path=%2Fhome%2Fada%2Fmusic" });
  });
});

describe("trusting a project", () => {
  it("shows what its files start, and sends the review that was read once agreed", async () => {
    const { user, sent } = page(`/projects/${NOTES}/trust`);
    expect(await screen.findByText("runners.local.executable")).toBeVisible();
    expect(screen.getByText('"./tools/pinned-runner"')).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Trust this project" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Trust field-notes?" });
    expect(sent("trust")).toBeUndefined();
    await user.click(within(dialog).getByRole("button", { name: "Trust this project" }));
    await waitFor(() => {
      expect(sent("trust")).toMatchObject({ project: NOTES, revision: "5b1c" });
    });
  });

  it("says so when the files changed since they were read", async () => {
    const error = new ApiError({ code: "project/stale", message: "changed" });
    const { user } = page(`/projects/${NOTES}/trust`, { refuse: { "harness/project/trust": error } });
    await user.click(await screen.findByRole("button", { name: "Trust this project" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Trust this project" }));
    expect(await screen.findByText(/changed since you read them/)).toBeVisible();
  });
});
