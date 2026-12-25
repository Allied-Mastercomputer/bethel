import { Badge } from "@allied/ui/badge";
import { Button } from "@allied/ui/button";
import { ErrorText } from "@allied/ui/error-text";
import { Note } from "@allied/ui/note";
import { Page, PageHeader } from "@allied/ui/web/page";
import { TrustRow } from "@allied/ui/web/settings-parts";
import { useNavigate } from "react-router";
import { useApiErrorMessage } from "../../api/api-error";
import { QueryView } from "../../api/query-view";
import { PageCrumbs } from "../../frame/page-crumbs";
import { useI18n } from "../../i18n/i18n-context";
import { useRequiredParams } from "../../lib/use-required-params";
import { SettingsCard } from "../../settings/settings-card";
import { ApiError, type ProjectTrustReview } from "../../wire";
import { useProjectCommands, useTrustProject, useTrustReview } from "../queries";

/** What a project's files would start on this machine, and trusting it or stopping to. */
export function TrustPage() {
  const { t } = useI18n();
  const { project } = useRequiredParams("project");
  const review = useTrustReview(project);
  return (
    <Page width="chat">
      <PageCrumbs
        crumbs={[
          { label: t("projects.title"), to: "/projects" },
          { label: review.data?.project.name ?? t("projects.trust") },
        ]}
      />
      <PageHeader title={t("projects.trust")} description={t("projects.trust.description")} />
      <QueryView query={review}>
        {(data) => <Review review={data} onStale={() => void review.refetch()} />}
      </QueryView>
    </Page>
  );
}

function Review({ review, onStale }: { readonly review: ProjectTrustReview; readonly onStale: () => void }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const message = useApiErrorMessage();
  const { project, settings, revision } = review;
  const trust = useTrustProject(project.name);
  const { untrust } = useProjectCommands();
  const failure = trust.error ?? untrust.error;
  const agree = () => {
    trust.run({ project: project.id, revision }).catch((error: unknown) => {
      if (error instanceof ApiError && error.code === "project/stale") {
        // the files changed since they were read here: show them again before asking again
        onStale();
      }
    });
  };
  return (
    <SettingsCard
      title={project.name}
      description={<span className="font-mono text-copy-13-mono break-all">{project.path}</span>}
      action={
        <Badge variant={project.trusted ? "success" : "warning"}>
          {t(project.trusted ? "projects.trusted" : "projects.notTrusted")}
        </Badge>
      }
    >
      <div className="flex flex-col gap-section-gap">
        {settings.length === 0 ? (
          <p className="text-copy-14 text-text-secondary">{t("projects.trust.none")}</p>
        ) : (
          <>
            <p className="text-copy-14 text-text-secondary">{t("projects.trust.programs")}</p>
            <div>
              {settings.map((setting) => (
                <TrustRow
                  key={`${setting.file}/${setting.key}`}
                  setting={setting.key}
                  layer={setting.layer}
                  value={setting.value}
                  file={setting.file}
                  skipped={project.trusted ? undefined : t("projects.trust.until", { what: setting.skipped })}
                />
              ))}
            </div>
          </>
        )}
        <Note variant="info">{t(project.trusted ? "projects.untrust.note" : "projects.trust.note")}</Note>
        {failure !== null && <ErrorText>{message(failure)}</ErrorText>}
        <div className="flex justify-end gap-row-gap">
          <Button variant="ghost" onClick={() => void navigate("/projects")}>
            {t(project.trusted ? "projects.trust.close" : "projects.trust.later")}
          </Button>
          {project.trusted ? (
            <Button
              variant="secondary"
              disabled={untrust.isPending}
              onClick={() => {
                untrust.run({ project: project.id }).catch(() => undefined);
              }}
            >
              {t("projects.untrust")}
            </Button>
          ) : (
            <Button disabled={trust.isPending} onClick={agree}>
              {t("projects.trust.action")}
            </Button>
          )}
        </div>
      </div>
    </SettingsCard>
  );
}