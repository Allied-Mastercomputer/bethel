import { Button } from "@allied/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@allied/ui/web/dialog";
import { Field } from "@allied/ui/field";
import { Input } from "@allied/ui/input";
import { useState, type ComponentProps } from "react";
import { useI18n } from "../i18n/i18n-context";

/** Names a new profile. Nothing is written yet: the profile is in the file once its first route is saved. */
export function ProfileDialog({
  taken,
  onName,
  onClose,
}: {
  /** The names in use. */
  readonly taken: readonly string[];
  readonly onName: (name: string) => void;
  readonly onClose: () => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const error = taken.includes(name)
    ? t("models.profile.taken")
    : name === "" || /^[\p{L}\p{N}._-]+$/u.test(name)
      ? undefined
      : t("models.profile.invalid");
  const submit: ComponentProps<"form">["onSubmit"] = (event) => {
    event.preventDefault();
    if (name !== "" && error === undefined) {
      onName(name);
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
            <DialogTitle>{t("models.profile.add")}</DialogTitle>
            <DialogDescription>{t("models.profile.add.description")}</DialogDescription>
          </DialogHeader>
          <Field label={t("models.name")} error={error}>
            <Input
              value={name}
              onChange={(event) => {
                setName(event.target.value);
              }}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("confirm.cancel")}
            </Button>
            <Button type="submit" disabled={name === "" || error !== undefined}>
              {t("models.profile.next")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}