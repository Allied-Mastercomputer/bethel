import { Button } from "@allied/ui/button";
import { ErrorText } from "@allied/ui/error-text";
import { Message } from "@allied/ui/message";
import { useI18n } from "../../../i18n/i18n-context";
import type { Echo } from "../../model/echoes";

/** The prompts on their way to the session; one that could not be sent can be sent again or dropped. */
export function SentPrompts({
  echoes,
  onRetry,
  onDrop,
}: {
  readonly echoes: readonly Echo[];
  readonly onRetry: (echo: Echo) => void;
  readonly onDrop: (echo: Echo) => void;
}) {
  const { t } = useI18n();
  return echoes.map((echo) => (
    <div key={echo.id} className="flex flex-col items-end gap-inline-gap">
      <Message sender="user">{echo.text}</Message>
      {echo.failed ? (
        <div className="flex items-center gap-inline-gap">
          <ErrorText role="alert">{t("composer.echo.failed")}</ErrorText>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onRetry(echo);
            }}
          >
            {t("composer.echo.retry")}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onDrop(echo);
            }}
          >
            {t("composer.echo.drop")}
          </Button>
        </div>
      ) : (
        <span className="text-label-12 text-text-tertiary">{t("composer.echo.sending")}</span>
      )}
    </div>
  ));
}
