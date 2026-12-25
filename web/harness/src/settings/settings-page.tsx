import { Page, PageHeader } from "@allied/ui/page";
import type { ReactNode } from "react";
import { PageCrumbs } from "../frame/page-crumbs";
import { useI18n } from "../i18n/i18n-context";

/** The column of a settings page, with its title and a line on it. */
export function SettingsPage({
  title,
  description,
  children,
}: {
  readonly title: string;
  readonly description: string;
  readonly children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <Page width="narrow">
      <PageCrumbs crumbs={[{ label: t("settings.title") }]} />
      <PageHeader title={title} description={description} />
      {children}
    </Page>
  );
}
