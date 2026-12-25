import { useState, type ComponentProps } from "react";
import { useI18n } from "../../i18n/i18n-context";
import { Button } from "@allied/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@allied/ui/web/dialog";
import { Input } from "@allied/ui/input";

/** A dialog that asks for a session title: to open, rename or fork a session. */
export function TitleDialog({
  heading,
  description,
  action,
  initial,
  onSubmit,
  onClose,
}: {
  readonly heading: string;
  readonly description: string;
  readonly action: string;
  readonly initial: string;
  readonly onSubmit: (title: string) => void;
  readonly onClose: () => void;
}) {
  const { t } = useI18n();
  const [title, setTitle] = useState(initial);
  const submit: ComponentProps<"form">["onSubmit"] = (event) => {
    event.preventDefault();
    if (title.trim() !== "") {
      onSubmit(title.trim());
    }
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent closeLabel={t("overlay.close")}>
        <form onSubmit={submit} className="flex flex-col gap-section-gap">
          <DialogHeader>
            <DialogTitle>{heading}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <Input
            aria-label={t("sessions.titleField")}
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
            }}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("confirm.cancel")}
            </Button>
            <Button type="submit" disabled={title.trim() === ""}>
              {action}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}