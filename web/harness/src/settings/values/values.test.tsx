import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoutes } from "../../../test/render-routes";
import { settingsRoutes } from "../routes";
import { valuesSection } from "./routes";

const heading = () => ({ title: "Notes", description: "What the notes keep." });
const page = (group: string) => {
  const { sent, ...rest } = renderRoutes(
    settingsRoutes([valuesSection(["runs", "notes", "missing"], heading)]),
    `/settings/values/${group}`,
  );
  return { ...rest, sent: () => sent("harness/settings/set") };
};

describe("the host's settings", () => {
  it("show each value with the layer it comes from, and what holds without one", async () => {
    page("runs");
    const tries = await screen.findByRole("textbox", { name: "Tries" });
    expect(tries).toHaveValue("5");
    expect(screen.getByRole("textbox", { name: "Most a run may cost" })).toHaveAttribute("placeholder", "no limit");
    expect(screen.getByRole("switch", { name: "Remove a note" })).toBeChecked();
    expect(screen.getByRole("switch", { name: "Add a note" })).not.toBeChecked();
  });

  it("show a setting that starts a program without a field", async () => {
    page("runs");
    expect(await screen.findByText("notify-send notes")).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Notify command" })).toBeNull();
  });

  it("write a number when its field is left, where it is held now", async () => {
    const { user, sent } = page("runs");
    const tries = await screen.findByRole("textbox", { name: "Tries" });
    await user.clear(tries);
    await user.type(tries, "12{Enter}");
    expect(tries).toHaveAccessibleDescription("At most 9.");
    expect(sent()).toBeUndefined();
    await user.clear(tries);
    await user.type(tries, "7{Enter}");
    await waitFor(() => {
      expect(sent()).toMatchObject({
        layer: "project",
        revision: "9b0d77e1c2f4a865",
        changes: [{ key: "runs.retries", value: { kind: "whole", number: 7 } }],
      });
    });
  });

  it("hand a value back to the layer below", async () => {
    const { user, sent } = page("runs");
    const runs = await screen.findByRole("region", { name: "Runs" });
    const [reset] = within(runs).getAllByRole("button", { name: /Reset/ });
    await user.click(reset!);
    await waitFor(() => {
      expect(sent()).toMatchObject({ layer: "project", changes: [{ key: "runs.retries", value: null }] });
    });
  });

  it("save settings of one block in one change", async () => {
    const { user, sent } = page("notes");
    const save = await screen.findByRole("button", { name: "Save" });
    expect(save).toBeDisabled();
    await user.type(screen.getByRole("textbox", { name: "Search server" }), "http://127.0.0.1:8100");
    expect(save).toBeDisabled();
    await user.type(screen.getByRole("textbox", { name: "Search model" }), "small");
    await user.click(save);
    await waitFor(() => {
      expect(sent()).toMatchObject({
        changes: [
          { key: "search.url", value: { kind: "text", text: "http://127.0.0.1:8100" } },
          { key: "search.model", value: { kind: "text", text: "small" } },
        ],
      });
    });
  });
});
