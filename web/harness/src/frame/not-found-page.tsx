import { Button } from "@allied/ui/button";
import { EmptyState } from "@allied/ui/empty-state";
import { Page } from "@allied/ui/web/page";
import { Link } from "react-router";
import { useI18n } from "../i18n/i18n-context";

/** What an address with nothing behind it shows. */
export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <Page width="narrow">
      <h1 className="sr-only">{t("notFound.title")}</h1>
      <EmptyState title={t("notFound.title")} hint={t("notFound.hint")}>
        <Button asChild variant="secondary">
          <Link to="/">{t("notFound.home")}</Link>
        </Button>
      </EmptyState>
    </Page>
  );
}