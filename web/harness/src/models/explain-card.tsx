import { Note } from "@allied/ui/note";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@allied/ui/table";
import { useI18n } from "../i18n/i18n-context";
import { SettingsCard } from "../settings/settings-card";
import type { ModelAlias, ModelExplain } from "../wire";

/** Which setting decided where each alias runs, with what is wrong and what is worth knowing. */
export function ExplainCard({
  explain,
  aliases,
}: {
  readonly explain: ModelExplain;
  readonly aliases: readonly ModelAlias[];
}) {
  const { t } = useI18n();
  const title = (alias: string) => aliases.find((a) => a.alias === alias)?.title ?? alias;
  return (
    <SettingsCard title={t("models.why")} description={t("models.why.description")}>
      <div className="flex flex-col gap-row-gap">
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
              <TableHead>{t("models.why.from")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {explain.rows.map((row) => (
              <TableRow key={`${row.alias}/${String(row.fallback)}`}>
                <TableCell>{row.fallback === 0 ? title(row.alias) : t("models.fallback", { n: row.fallback })}</TableCell>
                <TableCell>{row.runner}</TableCell>
                <TableCell className="text-copy-13 text-text-secondary">
                  {t("models.why.both", { route: row.route_from, model: row.model_from })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </SettingsCard>
  );
}
