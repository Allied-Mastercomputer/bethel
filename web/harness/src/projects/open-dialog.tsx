import { Button } from "@allied/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@allied/ui/web/dialog";
import { ErrorText } from "@allied/ui/error-text";
import { Field } from "@allied/ui/field";
import { Input } from "@allied/ui/input";
import { useState, type ComponentProps } from "react";
import { useNavigate } from "react-router";
import { useApiErrorMessage } from "../api/api-error";
import { useHarness } from "../harness/harness-context";
import { useI18n } from "../i18n/i18n-context";
import { ApiError, type ProjectRow } from "../wire";
import { useProjectCommands } from "./queries";

/** The codes whose reason only the host can tell: it names the folder and what it found there. */
const TOLD_BY_HOST: ReadonlySet<string> = new Set(["project/not-a-project", "project/other", "project/not-a-copy", "project/unreadable"]);

/** What became of the folder typed. */
type Found =
  /** A copy of another project, which has to become one of its own first. */
  | { readonly kind: "copy"; readonly of: string; readonly outside: readonly string[] }
  /** Opened, with paths in its settings that still lead out of the folder. */
  | { readonly kind: "opened"; readonly project: ProjectRow; readonly outside: readonly string[] };

/**
 * Opens a folder that is a project, or points a missing one (`locate`) at its new folder. A copy is offered an id of
 * its own; a folder that is no project is offered the app's way to make one.
 */
export function OpenDialog({
  locate,
  onOpened,
  onClose,
}: {
  readonly locate?: ProjectRow | undefined;
  readonly onOpened: (project: ProjectRow) => void;
  readonly onClose: () => void;
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const message = useApiErrorMessage();
  const { newProjectPath } = useHarness();
  const { open, rekey } = useProjectCommands();
  const [path, setPath] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const busy = open.isPending || rekey.isPending;
  const error = rekey.error ?? open.error;
  const code = error instanceof ApiError ? error.code : undefined;

  const submit: ComponentProps<"form">["onSubmit"] = (event) => {
    event.preventDefault();
    void open
      .run({ path: path.trim(), ...(locate === undefined ? {} : { expect: locate.id }) })
      .then((opened) => {
        if (opened?.kind === "copy") {
          setFound(opened);
        } else if (opened !== undefined) {
          onOpened(opened.project);
        }
      })
      // the reason shows under the field
      .catch(() => undefined);
  };
  const separate = () => {
    void rekey
      .run({ path: path.trim() })
      .then((made) => {
        if (made === undefined) {
          return;
        }
        if (made.outside.length === 0) {
          onOpened(made.project);
        } else {
          setFound({ kind: "opened", project: made.project, outside: made.outside });
        }
      })
      .catch(() => undefined);
  };

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) {
          onClose();
        }
      }}
    >
      <DialogContent closeLabel={t("overlay.close")}>
        <form onSubmit={submit} className="flex flex-col gap-section-gap">
          <DialogHeader>
            <DialogTitle>{locate ? t("projects.locate.title", { name: locate.name }) : t("projects.open")}</DialogTitle>
            <DialogDescription>{t(locate ? "projects.locate.description" : "projects.open.description")}</DialogDescription>
          </DialogHeader>
          <Field label={t("projects.path")} description={t("projects.path.description")}>
            <Input
              value={path}
              autoComplete="off"
              spellCheck={false}
              className="font-mono"
              disabled={busy || found !== null}
              onChange={(event) => {
                setPath(event.target.value);
                open.reset();
                rekey.reset();
              }}
            />
          </Field>
          {error !== null && (
            <ErrorText>{code !== undefined && TOLD_BY_HOST.has(code) ? error.message : message(error)}</ErrorText>
          )}
          {found !== null && (
            <div role="status" className="flex flex-col gap-row-gap text-copy-14 text-text-secondary">
              <p>
                {found.kind === "copy"
                  ? t("projects.copy", { of: found.of })
                  : t("projects.copy.done", { name: found.project.name })}
              </p>
              {found.outside.length > 0 && (
                <>
                  <p>{t("projects.copy.outside")}</p>
                  <ul className="flex flex-col gap-inline-gap font-mono text-copy-13-mono text-text-primary">
                    {found.outside.map((line) => (
                      <li key={line} className="break-all">
                        {line}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("confirm.cancel")}
            </Button>
            {code === "project/not-a-project" && newProjectPath !== undefined && (
              <Button
                type="button"
                onClick={() => void navigate(`${newProjectPath}?path=${encodeURIComponent(path.trim())}`)}
              >
                {t("projects.new")}
              </Button>
            )}
            {found === null && code !== "project/not-a-project" && (
              <Button type="submit" disabled={path.trim() === "" || busy}>
                {t("projects.open.action")}
              </Button>
            )}
            {found?.kind === "copy" && (
              <Button type="button" disabled={busy} onClick={separate}>
                {t("projects.copy.action")}
              </Button>
            )}
            {found?.kind === "opened" && (
              <Button
                type="button"
                onClick={() => {
                  onOpened(found.project);
                }}
              >
                {t("projects.open.action")}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}