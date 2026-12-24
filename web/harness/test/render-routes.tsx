import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@allied/ui/tooltip";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider, type RouteObject } from "react-router";
import { vi } from "vitest";
import { methodFixtures, streamFixtures } from "../fixtures/index";
import { ApiProvider } from "../src/api/api-provider";
import { fixtureConnection, type Fixtures } from "../src/api/fixture-connection";
import { AppearanceContext } from "../src/appearance/appearance-context";
import { appearanceSchema, type Appearance } from "../src/appearance/settings";
import { ConfirmProvider } from "../src/confirm/confirm-provider";
import { METHODS } from "../src/gen/methods.ts";
import { HarnessContext, type HarnessConfig } from "../src/harness/harness-context";
import { harnessCatalogs } from "../src/i18n/catalogs";
import { I18nProvider } from "../src/i18n/i18n-provider";
import { ApiError } from "../src/wire";

/** What a test may set about the app around the routes. */
export interface Setting {
  /** Methods the host answers with an error. */
  readonly refuse?: Readonly<Record<string, ApiError>>;
  readonly config?: Partial<HarnessConfig>;
}

/**
 * Renders `routes` at `path` over the fixtures: the user, the router, the calls sent (`sent` gives the arguments of the
 * first call of a method) and the changes asked of the appearance.
 */
export function renderRoutes(routes: RouteObject[], path: string, { refuse = {}, config = {} }: Setting = {}) {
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
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const appearance: Appearance = { mode: "dark", density: "comfortable", theme: "neutral" };
  const schema = appearanceSchema({ storageKey: "look", themes: ["neutral", "github", "own"], defaults: appearance });
  const updateAppearance = vi.fn();
  render(
    <HarnessContext
      value={{ useNav: () => ({ items: [] }), brand: <span>The brand</span>, useWorkspaces: () => [], sessionRowMenu: [], ...config }}
    >
      <ApiProvider connection={connection}>
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
          <I18nProvider catalogs={harnessCatalogs}>
            <TooltipProvider>
              <ConfirmProvider>
                <AppearanceContext value={{ appearance, schema, update: updateAppearance }}>
                  <RouterProvider router={router} />
                </AppearanceContext>
              </ConfirmProvider>
            </TooltipProvider>
          </I18nProvider>
        </QueryClientProvider>
      </ApiProvider>
    </HarnessContext>,
  );
  const sent = (method: string) => calls.find((call) => call.method === method)?.args;
  return { user: userEvent.setup(), router, sent, updateAppearance };
}
