import { Badge } from "@allied/ui/badge";
import { Button } from "@allied/ui/button";
import { ErrorText } from "@allied/ui/error-text";
import { SettingsLayerBadge } from "@allied/ui/web/settings-parts";
import { SettingsRow } from "@allied/ui/web/workspace-shell";
import { Link } from "react-router";
import { useApiErrorMessage } from "../../api/api-error";
import { useI18n } from "../../i18n/i18n-context";
import type { SettingsSection } from "../../settings/section";
import { SettingsCard, stackedRow } from "../../settings/settings-card";
import { useSettingsWorkspace } from "../../settings/use-settings-workspace";
import { useProjectCommands, useProjects } from "../queries";

/** Whether the open project's files may start programs on this machine; nothing while no project is open. */
function TrustCard() {
  const { t } = useI18n();
  const message = useApiErrorMessage();
  const { untrust } = useProjectCommands();
  const open = useSettingsWorkspace();
  const project = useProjects().data?.find(({ id }) => id === open);
  if (project === undefined) {
    return null;
  }
  return (
    <SettingsCard title={t("projects.trust")} description={t("projects.trust.description")}>
      <SettingsRow label={t("projects.trust.action")} description={t("projects.trust.note")} className={stackedRow}>
        <span className="flex shrink-0 flex-wrap items-center gap-row-gap">
          <Badge size="sm" variant={project.trusted ? "success" : "warning"}>
            {t(project.trusted ? "projects.trusted" : "projects.notTrusted")}
          </Badge>
          {project.trusted ? (
            <Button
              size="sm"
              variant="secondary"
              disabled={untrust.isPending}
              onClick={() => {
                // the reason shows under the row
                untrust.run({ project: project.id }).catch(() => undefined);
              }}
            >
              {t("projects.untrust")}
            </Button>
          ) : (
            <Button asChild size="sm" variant="secondary">
              <Link to={`/projects/${project.id}/trust`}>{t("projects.trust.review")}</Link>
            </Button>
          )}
          <SettingsLayerBadge>{t("projects.trust.kept")}</SettingsLayerBadge>
        </span>
      </SettingsRow>
      {untrust.isError && <ErrorText role="alert">{message(untrust.error)}</ErrorText>}
    </SettingsCard>
  );
}

export const section: SettingsSection = {
  useHeading: () => {
    const { t } = useI18n();
    return { title: t("projects.trust"), description: t("projects.trust.description") };
  },
  parts: [{ path: "trust", Card: TrustCard }],
};
