import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoutes, type Setting } from "../../test/render-routes";
import { ApiError } from "../wire";
import { modelsRoutes } from "./routes";

const page = (path: string, setting?: Setting) => {
  const { sent, ...rest } = renderRoutes([...modelsRoutes], `/models/${path}`, setting);
  return { ...rest, sent: (method: string) => sent(`harness/model/${method}`) };
};

describe("where the model settings live", () => {
  it("lists the layers with their files and what to know about each", async () => {
    page("layers");
    expect(await screen.findByText("/home/ada/.config/notes/config.toml")).toBeVisible();
    expect(screen.getByText("Part of the program.")).toBeVisible();
    expect(screen.getByText("Not trusted: settings that start a program are skipped.")).toBeVisible();
  });
});

describe("the runners", () => {
  it("shows each with whether it runs, its settings and the layer each comes from", async () => {
    page("runners");
    const provider = await screen.findByRole("article", { name: "provider" });
    expect(within(provider).getByText("Cannot run")).toBeVisible();
    expect(within(provider).getByText("PROVIDER_KEY is not set")).toBeVisible();
    const local = screen.getByRole("article", { name: "local" });
    expect(await within(local).findByText("needs trust")).toBeVisible();
    expect(within(local).getByText("/opt/local/bin/agent")).toBeVisible();
  });

  it("locks a setting that starts a program and names its file", async () => {
    const { user } = page("runners");
    const local = await screen.findByRole("article", { name: "local" });
    const change = within(local).getByRole("button", { name: "Edit" });
    await waitFor(() => {
      expect(change).toBeEnabled();
    });
    await user.click(change);
    const field = screen.getByLabelText("executable");
    expect(field).toBeDisabled();
    expect(field).toHaveAccessibleDescription(/Changed in the file only: \/home\/ada/);
  });

  it("asks before it takes a runner out, and sends the revision it read", async () => {
    const { user, sent } = page("runners");
    const provider = await screen.findByRole("article", { name: "provider" });
    await user.click(await within(provider).findByRole("button", { name: "Remove" }));
    expect(sent("remove-runner")).toBeUndefined();
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Remove" }));
    await waitFor(() => {
      expect(sent("remove-runner")).toMatchObject({ layer: "user", revision: "5b1c", runner: "provider" });
    });
  });

  it("asks before it spends tokens on a test", async () => {
    const { user, sent } = page("runners");
    const local = await screen.findByRole("article", { name: "local" });
    await user.click(within(local).getByRole("button", { name: "Test" }));
    expect(sent("test")).toBeUndefined();
    await user.click(await screen.findByRole("button", { name: "Send" }));
    expect(await screen.findByText("medium answered in 1.8 s.")).toBeVisible();
  });
});

describe("the profiles", () => {
  it("shows the profile in use, what each route comes to and which setting decided it", async () => {
    page("profiles");
    const routes = await screen.findByRole("table", { name: "Routes of the profile default" });
    const writing = within(routes).getByRole("row", { name: /Writing/ });
    expect(writing).toHaveTextContent("spare");
    await waitFor(() => {
      expect(writing).toHaveTextContent("the built-in program table");
    });
    const why = await screen.findByRole("region", { name: "Why each one runs there" });
    expect(within(why).getByText(/profiles.default.agent \(user\)/)).toBeVisible();
  });

  it("sends a route to the layer picked, with the revision it read", async () => {
    const { user, sent } = page("profiles");
    const change = await screen.findByRole("button", { name: "Edit Chat" });
    await waitFor(() => {
      expect(change).toBeEnabled();
    });
    await user.click(change);
    await user.click(screen.getByRole("button", { name: "Add a fallback" }));
    await user.click(screen.getByRole("button", { name: "Save to This machine" }));
    await waitFor(() => {
      expect(sent("set-route")).toMatchObject({
        layer: "user",
        revision: "5b1c",
        profile: "default",
        alias: "agent",
        route: { first: { runner: "local", effort: "high" }, fallback: [{ runner: "local" }] },
      });
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("keeps the dialog open with the host's reason when a change is refused", async () => {
    const error = new ApiError({ code: "settings/refused", message: "model huge is not offered" });
    const { user } = page("profiles", { refuse: { "harness/model/set-route": error } });
    const change = await screen.findByRole("button", { name: "Edit Chat" });
    await waitFor(() => {
      expect(change).toBeEnabled();
    });
    await user.click(change);
    await user.click(screen.getByRole("button", { name: "Save to This machine" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("model huge is not offered");
    expect(screen.getByRole("dialog")).toBeVisible();
  });

  it("fills a new profile from its name on, and writes it with its first route", async () => {
    const { user, sent } = page("profiles");
    const add = await screen.findByRole("button", { name: "New profile" });
    await waitFor(() => {
      expect(add).toBeEnabled();
    });
    await user.click(add);
    await user.type(screen.getByLabelText("Name"), "fast");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getAllByText("Not routed: work of this kind cannot run.")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Use this profile" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Edit Writing" }));
    await user.click(screen.getByRole("button", { name: "Save to This machine" }));
    await waitFor(() => {
      expect(sent("set-route")).toMatchObject({ profile: "fast", alias: "main", route: { fallback: [] } });
    });
  });
});
