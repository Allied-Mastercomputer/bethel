import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiProvider } from "@allied/harness-web/api/api-provider";
import type { MuxStatus } from "@allied/harness-web/wire";
import { ConfirmProvider } from "@allied/harness-web/confirm/confirm-provider";
import { HarnessProvider } from "@allied/harness-web/harness/harness-provider";
import type { HarnessConfig } from "@allied/harness-web/harness/harness-context";
import { harnessCatalogs } from "@allied/harness-web/i18n/catalogs";
import { I18nProvider } from "@allied/harness-web/i18n/i18n-provider";
import { PanelRegistryProvider } from "@allied/harness-web/panel/panel-registry";
import { sessionRowMenu } from "@allied/harness-web/sessions/components/session-tree/row-menu-items";
import { ToolPreviewProvider } from "@allied/harness-web/tool-previews/tool-preview";
import { Toaster } from "@allied/ui/sonner";
import { TooltipProvider } from "@allied/ui/tooltip";
import { MessagesSquare } from "lucide-react";
import { useState, type ReactNode } from "react";
import { createMemoryRouter, RouterProvider, type RouteObject } from "react-router";
import { mockConnection } from "./connection";

/** A stand-in app: one navigation entry, a wordmark and the fixtures' workspace. */
const config: HarnessConfig = {
  nav: [{ to: "/", label: "sessions.title", icon: MessagesSquare, end: true }],
  brand: <span className="text-title text-accent-default">Allied</span>,
  useWorkspaces: () => [{ id: "rain-city", name: "Rain City" }],
  sessionRowMenu,
};

/** The app-wide providers around `children`, on the mock connection at `status`. */
export function Stage({
  status = "open",
  toaster = true,
  children,
}: {
  readonly status?: MuxStatus;
  /** Off when a story puts several stages side by side (one toaster region per page). */
  readonly toaster?: boolean;
  readonly children: ReactNode;
}) {
  const [connection] = useState(() => mockConnection(status));
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  return (
    <HarnessProvider config={config}>
      <ApiProvider connection={connection}>
        <QueryClientProvider client={queryClient}>
          <I18nProvider catalogs={harnessCatalogs}>
            <TooltipProvider>
              <ConfirmProvider>
                <PanelRegistryProvider kinds={[]}>
                  <ToolPreviewProvider previews={[]}>{children}</ToolPreviewProvider>
                </PanelRegistryProvider>
                {toaster && <Toaster />}
              </ConfirmProvider>
            </TooltipProvider>
          </I18nProvider>
        </QueryClientProvider>
      </ApiProvider>
    </HarnessProvider>
  );
}

/** `routes` in a memory router opened at `path`, inside the stage. */
export function StagedRoutes({
  routes,
  path,
  status,
}: {
  readonly routes: RouteObject[];
  readonly path: string;
  readonly status?: MuxStatus;
}) {
  const [router] = useState(() => createMemoryRouter(routes, { initialEntries: [path] }));
  return (
    <Stage status={status}>
      <RouterProvider router={router} />
    </Stage>
  );
}
