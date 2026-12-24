import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@allied/ui/select";
import { useId } from "react";
import { useI18n } from "../i18n/i18n-context";
import type { SettingsEdit } from "./use-settings-edit";

/** Which file the changes of a page go to; nothing when none can be written. */
export function LayerSelect({ edit }: { readonly edit: SettingsEdit }) {
  const { t } = useI18n();
  const id = useId();
  if (edit.layer === undefined) {
    return null;
  }
  return (
    <div className="flex flex-wrap items-center gap-row-gap text-copy-13 text-text-secondary">
      <span id={id}>{t("models.layer")}</span>
      <Select value={edit.layer.id} onValueChange={edit.pickLayer}>
        <SelectTrigger size="sm" aria-labelledby={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {edit.writable.map((layer) => (
            <SelectItem key={layer.id} value={layer.id} description={layer.path}>
              {layer.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
