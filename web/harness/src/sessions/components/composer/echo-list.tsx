import { useI18n } from "../../../i18n/i18n-context";
import { cn } from "@allied/ui/cn";
import { Button } from "@allied/ui/button";
import type { Echo } from "../../model/echoes";

/**
 * Prompts sent but not yet in the session's events, as dim user bubbles; a failed one turns into an error row with
 * "Send again".
 */
export function EchoList({
  echoes,
  onRetry,
  onDrop,
}: {
  readonly echoes: readonly Echo[];
  readonly onRetry: (echo: Echo) => void;
  readonly onDrop: (echo: Echo) => void;
}) {
  const { t } = useI18n();
  if (echoes.length === 0) {
    return null;
  }
  return (
    <ol aria-label={t("composer.echo.sending")} className="flex flex-col gap-row-gap">
      {echoes.map((echo) => (
        <li key={echo.id} className="ml-auto flex max-w-reader-measure flex-col items-end gap-inline-gap">
          <p
            className={cn(
              "rounded-card bg-agent-user-message px-padding-x py-padding-y text-body whitespace-pre-wrap",
              !echo.failed && "opacity-60",
            )}
          >
            {echo.text}
          </p>
          {echo.failed ? (
            <p role="alert" className="flex items-center gap-row-gap text-caption text-status-danger-fg">
              <span aria-hidden className="size-indicator rounded-pill bg-status-danger-fg" />
              {t("composer.echo.failed")}
              <Button
                variant="link"
                size="sm"
                className="h-auto px-0"
                onClick={() => {
                  onRetry(echo);
                }}
              >
                {t("composer.echo.retry")}
              </Button>
              <Button
                variant="link"
                size="sm"
                className="h-auto px-0"
                onClick={() => {
                  onDrop(echo);
                }}
              >
                {t("composer.echo.drop")}
              </Button>
            </p>
          ) : (
            <span className="text-caption text-muted-foreground">{t("composer.echo.sending")}</span>
          )}
        </li>
      ))}
    </ol>
  );
}
