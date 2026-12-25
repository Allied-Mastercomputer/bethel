import { Page } from "@allied/ui/web/page";
import { useRef } from "react";
import { PageCrumbs } from "../../frame/page-crumbs";
import { useI18n } from "../../i18n/i18n-context";
import { SettingsGroup } from "../components/settings-group";
import type { SettingsSection } from "../section";
import { usePartInView } from "../use-part-in-view";

/** Every setting on one page, section by section; `part` is the card the address leads to. */
export function SettingsPage({
  part,
  sections,
}: {
  readonly part: string;
  readonly sections: readonly SettingsSection[];
}) {
  const { t } = useI18n();
  const content = useRef<HTMLDivElement>(null);
  usePartInView(content, part);
  return (
    <Page width="narrow">
      <PageCrumbs crumbs={[{ label: t("settings.title") }]} />
      <div ref={content} className="flex flex-col gap-region-gap">
        {sections.map((section, index) => (
          <SettingsGroup key={section.parts[0]?.path} section={section} first={index === 0} />
        ))}
      </div>
    </Page>
  );
}