import { Badge } from "@allied/ui/badge";
import type { ReactNode } from "react";
import { useI18n } from "../../i18n/i18n-context";
import type { ModelExplain } from "../../wire";

function Check({
  variant,
  label,
  children,
}: {
  readonly variant: "success" | "info" | "danger";
  readonly label: string;
  readonly children: ReactNode;
}) {
  return (
    <li className="flex items-start gap-row-gap">
      <Badge variant={variant} size="sm">
        {label}
      </Badge>
      {children}
    </li>
  );
}

/** What the host found when it followed every route of the profile in use. */
export function RouteChecks({ explain }: { readonly explain: ModelExplain }) {
  const { t } = useI18n();
  const fallbacks = explain.rows.filter(({ fallback }) => fallback > 0).length;
  return (
    <section className="flex flex-col gap-row-gap">
      <h3 className="text-label-13 text-text-primary">{t("models.check")}</h3>
      <ul className="flex flex-col gap-row-gap text-copy-13 text-text-primary">
        {explain.problems.map((problem) => (
          <Check key={problem} variant="danger" label={t("models.check.problem")}>
            {problem}
          </Check>
        ))}
        {explain.problems.length === 0 && (
          <Check variant="success" label={t("models.check.note")}>
            {t("models.check.resolves", { routes: explain.rows.length - fallbacks, fallbacks })}
          </Check>
        )}
        {explain.warnings.map((warning) => (
          <Check key={warning} variant="info" label={t("models.check.note")}>
            {warning}
          </Check>
        ))}
      </ul>
    </section>
  );
}
