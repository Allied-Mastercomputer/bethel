import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoutes, type Setting } from "../../test/render-routes";
import { settingsRoutes } from "../settings/routes";
import { ApiError } from "../wire";
import { modelsSection } from "./routes";

const page = (part: string, setting?: Setting) => {
  const { sent, ...rest } = renderRoutes(settingsRoutes([modelsSection()]), `/settings/models/${part}`, setting);
  return { ...rest, sent: (method: string) => sent(`harness/model/${method}`) };
};

/** A button once the settings behind it are read. */
const ready = async (name: string) => {
  const button = await screen.findByRole("button", { name });
  await waitFor(() => {
    expect(button).toBeEnabled();
  });
  return button;
};

describe("the model settings", () => {
  it("list the layers with their files and what to know about each", async () => {
    page("layers");
    expect(await screen.findByText("/home/ada/.config/notes/config.toml")).toBeVisible();
    expect(screen.getByText("Part of the program.")).toBeVisible();
    expect(screen.getByText("Not trusted: settings that start a program are skipped.")).toBeVisible();
  });

  it("show each runner with its settings, the layer each comes from and its key", async () => {
    page("runners");
    const provider = await screen.findByRole("article", { name: "provider" });
    expect(within(provider).getByText("not set")).toBeVisible();
    const local = screen.getByRole("article", { name: "local" });
    expect(await within(local).findByText("needs trust")).toBeVisible();
    expect(within(local).getByText("/opt/local/bin/agent")).toBeVisible();
  });

  it("lock a setting that starts a program and name its file", async () => {
    const { user } = page("runners");
    await user.click(await ready("Edit local"));
    const field = screen.getByLabelText("executable");
    expect(field).toBeDisabled();
    expect(field).toHaveAccessibleDescription(/Changed in the file only: \/home\/ada/);
  });

  it("show the profile in use, what each route comes to and what the host found", async () => {
    const { user } = page("profiles");
    const routes = await screen.findByRole("table", { name: "Routes of the profile default" });
    const main = within(routes).getByRole("row", { name: /^main/ });
    expect(main).toHaveTextContent("spare");
    await waitFor(() => {
      expect(main).toHaveTextContent("the built-in program table");
    });
    expect(screen.getByText(/PROVIDER_KEY is not set/, { selector: "li" })).toBeVisible();
    await user.click(await ready("Explain the routes"));
    expect(screen.getByText(/profiles.default.agent \(user\)/)).toBeVisible();
  });

  it("make a profile from its name on, alias by alias, with the revision they read", async () => {
    const { user, sent } = page("profiles");
    await user.click(await ready("New profile…"));
    await user.type(screen.getByLabelText("Name"), "fast");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: "Add a fallback" }));
    await user.click(screen.getByRole("button", { name: "Save to This machine" }));
    await waitFor(() => {
      expect(sent("set-route")).toMatchObject({
        layer: "user",
        revision: "5b1c",
        profile: "fast",
        alias: "strong",
        route: { first: { runner: "local" }, fallback: [{ runner: "local" }] },
      });
    });
    expect(await screen.findByRole("dialog", { name: "Writing" })).toBeVisible();
  });

  it("keep the dialog open with the host's reason when a change is refused", async () => {
    const error = new ApiError({ code: "settings/refused", message: "model huge is not offered" });
    const { user } = page("profiles", { refuse: { "harness/model/set-route": error } });
    await user.click(await ready("New profile…"));
    await user.type(screen.getByLabelText("Name"), "fast");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: "Save to This machine" }));
    expect(await within(screen.getByRole("dialog")).findByText("model huge is not offered")).toBeVisible();
  });
});
