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
import { fixtureConnection, type Fixtures } from "@allied/harness-web/api/fixture-connection";
import { methodFixtures, streamFixtures } from "@allied/harness-web/fixtures";
import { ScreenStage } from "@allied/workshop/stage";
import { useState, type ReactNode } from "react";
import type { RouteObject } from "react-router";
// the method table is generated beside the fixtures; the package exports only its types
import { METHODS } from "../../../harness/src/gen/methods.ts";

/** The session API's own fixtures. */
const fixtures: Fixtures = {
  kinds: METHODS,
  methods: methodFixtures as unknown as Fixtures["methods"],
  streams: streamFixtures as unknown as Fixtures["streams"],
};

/** A stand-in app: one navigation entry, a wordmark, the fixtures' workspace as the open one, and a status card. */
const config: HarnessConfig = {
  nav: [{ to: "/", label: "sessions.title", icon: MessagesSquare, end: true }],
  brand: <span className="text-title text-accent-default">Allied</span>,
  useWorkspaces: () => [{ id: "handbook", name: "Handbook" }],
  useWorkspaceSwitch: () => ({ title: "Handbook", detail: "2 sessions", onSelect: () => undefined }),
  useSidebarStatus: () => ({ title: "Connected", detail: "Every session is up to date." }),
  sessionRowMenu,
};

/** The app-wide providers around `children`, on the fixture connection at `status`. */
export function Stage({
  status = "open",
  toaster = true,
  queryClient: given,
  children,
}: {
  readonly status?: MuxStatus | undefined;
  /** Off when a story puts several stages side by side (one toaster region per page). */
  readonly toaster?: boolean;
  /** The screen stage's client, when the stage wraps a whole app. */
  readonly queryClient?: QueryClient;
  readonly children: ReactNode;
}) {
  const [connection] = useState(() => fixtureConnection(fixtures, status));
  const [own] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  const queryClient = given ?? own;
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
  return (
    <ScreenStage
      path={path}
      routes={routes}
      wrap={(app, queryClient) => (
        <Stage status={status} queryClient={queryClient}>
          {app}
        </Stage>
      )}
    />
  );
}
