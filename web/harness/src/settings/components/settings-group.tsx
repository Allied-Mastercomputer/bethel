import type { SettingsSection } from "../section";

/** The cards of one section under its heading; each can be found by its address, and one with nothing to show takes no room. */
export function SettingsGroup({ section, first }: { readonly section: SettingsSection; readonly first: boolean }) {
  const { title, description } = section.useHeading();
  const Heading = first ? "h1" : "h2";
  return section.parts.map(({ path, Card }, index) => (
    <div key={path} data-part={path} className="flex scroll-mt-region-gap flex-col gap-region-gap empty:hidden">
      {index === 0 && (
        <header
          className={`flex flex-col gap-inline-gap ${first ? "" : "border-t border-line-subtle pt-section-gap"}`}
        >
          <Heading className="text-heading-24 text-text-primary">{title}</Heading>
          <p className="text-copy-14 text-text-secondary">{description}</p>
        </header>
      )}
      <Card />
    </div>
  ));
}
