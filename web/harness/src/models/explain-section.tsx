import { Note } from "@allied/ui/note";
import { SectionHeader } from "@allied/ui/section-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@allied/ui/table";
import { useI18n } from "../i18n/i18n-context";
import type { ModelAlias, ModelExplain } from "../wire";

/** Where each alias runs in the end and which setting decided it, with what is wrong and what is worth knowing. */
export function ExplainSection({
  explain,
  aliases,
}: {
  readonly explain: ModelExplain;
  readonly aliases: readonly ModelAlias[];
}) {
  const { t } = useI18n();
  const title = (alias: string) => aliases.find((a) => a.alias === alias)?.title ?? alias;
  return (
    <section aria-labelledby="models-why" className="flex flex-col gap-inset">
      <SectionHeader id="models-why" title={t("models.why")} />
      {explain.problems.map((problem) => (
        <Note key={problem} variant="danger">
          {problem}
        </Note>
      ))}
      {explain.warnings.map((warning) => (
        <Note key={warning} variant="warning">
          {warning}
        </Note>
      ))}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("models.why.alias")}</TableHead>
            <TableHead>{t("models.runner")}</TableHead>
            <TableHead>{t("models.model")}</TableHead>
            <TableHead>{t("models.effort")}</TableHead>
            <TableHead>{t("models.why.from")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {explain.rows.map((row) => (
            <TableRow key={`${row.alias}/${row.fallback}`}>
              <TableCell>{row.fallback === 0 ? title(row.alias) : t("models.fallback", { n: row.fallback })}</TableCell>
              <TableCell>{row.runner}</TableCell>
              <TableCell>{row.model}</TableCell>
              <TableCell>{t(row.effort === null ? "models.effort.default" : `models.effort.${row.effort}`)}</TableCell>
              <TableCell className="text-text-secondary">
                {t("models.why.both", { route: row.route_from, model: row.model_from })}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}
