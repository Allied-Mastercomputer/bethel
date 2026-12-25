import { Button } from "@allied/ui/button";
import { ErrorCard } from "@allied/ui/error-card";
import { Page } from "@allied/ui/web/page";
import { isRouteErrorResponse, useRouteError } from "react-router";
import { useI18n } from "../i18n/i18n-context";
import { NotFoundPage } from "./not-found-page";

/** What shows in place of a page that broke: the reason and a way to load it again. */
export function RouteErrorPage() {
  const { t } = useI18n();
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundPage />;
  }
  return (
    <Page width="narrow">
      <h1 className="sr-only">{t("pageError.title")}</h1>
      <ErrorCard
        title={t("pageError.title")}
        action={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              window.location.reload();
            }}
          >
            {t("pageError.reload")}
          </Button>
        }
      >
        {error instanceof Error ? error.message : null}
      </ErrorCard>
    </Page>
  );
}