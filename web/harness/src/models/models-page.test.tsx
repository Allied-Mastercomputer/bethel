import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@allied/ui/tooltip";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { methodFixtures, streamFixtures } from "../../fixtures/index";
import { ApiProvider } from "../api/api-provider";
import { fixtureConnection, type Fixtures } from "../api/fixture-connection";
import { ConfirmProvider } from "../confirm/confirm-provider";
import { METHODS } from "../gen/methods.ts";
import { harnessCatalogs } from "../i18n/catalogs";
import { I18nProvider } from "../i18n/i18n-provider";
import { ApiError } from "../wire";
import { ModelsPage } from "./models-page";

/** The page over the fixtures, with every call written down; `refuse` answers a method with an error instead. */
function page(refuse: Readonly<Record<string, ApiError>> = {}) {
  const connection = fixtureConnection({
    kinds: METHODS,
    methods: methodFixtures as unknown as Fixtures["methods"],
    streams: streamFixtures as unknown as Fixtures["streams"],
  });
  const calls: { method: string; args: unknown }[] = [];
  const send = connection.client.call.bind(connection.client);
  vi.spyOn(connection.client, "call").mockImplementation(((method: never, args: never) => {
    calls.push({ method, args });
    const error = refuse[method];
    return error === undefined ? send(method, args) : Promise.reject(error);
  }) as typeof send);
  render(
    <ApiProvider connection={connection}>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <I18nProvider catalogs={harnessCatalogs}>
          <TooltipProvider>
            <ConfirmProvider>
              <MemoryRouter>
                <ModelsPage />
              </MemoryRouter>
            </ConfirmProvider>
          </TooltipProvider>
        </I18nProvider>
      </QueryClientProvider>
    </ApiProvider>,
  );
  const sent = (method: string) => calls.find((call) => call.method === `harness/model/${method}`)?.args;
  return { user: userEvent.setup(), sent };
}

describe("the model settings", () => {
  it("shows the runners, the profile in use and why each alias runs where it does", async () => {
    page();
    const runners = await screen.findByRole("region", { name: "Runners" });
    expect(within(runners).getByText("provider")).toBeVisible();
    expect(within(runners).getByText(/PROVIDER_KEY is not set/)).toBeVisible();
    const profile = screen.getByRole("region", { name: "Profile" });
    expect(within(profile).getByText("local → spare")).toBeVisible();
    const why = await screen.findByRole("region", { name: "Why each one runs there" });
    expect(within(why).getByText(/profiles.default.agent \(user\)/)).toBeVisible();
  });

  it("sends a route to the layer picked, with the revision it read", async () => {
    const { user, sent } = page();
    await user.click(await screen.findByRole("button", { name: "Edit Chat" }));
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

  it("locks a setting that starts a program and names its file", async () => {
    const { user } = page();
    const runners = await screen.findByRole("region", { name: "Runners" });
    await user.click(within(runners).getAllByRole("button", { name: "Edit" })[0] as HTMLElement);
    const field = screen.getByLabelText("executable");
    expect(field).toBeDisabled();
    expect(field).toHaveAccessibleDescription(/Changed in the file only: \/home\/ada/);
  });

  it("keeps the dialog open with the host's reason when a change is refused", async () => {
    const error = new ApiError({ code: "settings/refused", message: "model huge is not offered" });
    const { user } = page({ "harness/model/set-route": error });
    await user.click(await screen.findByRole("button", { name: "Edit Chat" }));
    await user.click(screen.getByRole("button", { name: "Save to This machine" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("model huge is not offered");
    expect(screen.getByRole("dialog")).toBeVisible();
  });

  it("fills a new profile from its name on, and writes it with its first route", async () => {
    const { user, sent } = page();
    await user.click(await screen.findByRole("button", { name: "New profile" }));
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

  it("asks before it spends tokens on a test", async () => {
    const { user, sent } = page();
    const runners = await screen.findByRole("region", { name: "Runners" });
    await user.click(within(runners).getAllByRole("button", { name: "Test" })[0] as HTMLElement);
    expect(sent("test")).toBeUndefined();
    await user.click(await screen.findByRole("button", { name: "Send" }));
    expect(await screen.findByText("medium answered in 1.8 s.")).toBeVisible();
  });
});
