import type { WorkRef } from "../../../wire";
import { AtSignIcon, ImageIcon, XIcon } from "lucide-react";
import { useI18n } from "../../../i18n/i18n-context";
import type { PickedImage } from "../../model/attachments";

/** What goes along with the prompt: mentioned units and images, each removable. */
export function AttachmentChips({
  units,
  images,
  onRemoveUnit,
  onRemoveImage,
}: {
  readonly units: readonly WorkRef[];
  readonly images: readonly PickedImage[];
  readonly onRemoveUnit: (index: number) => void;
  readonly onRemoveImage: (index: number) => void;
}) {
  const { t } = useI18n();
  if (units.length === 0 && images.length === 0) {
    return null;
  }
  const chip =
    "flex items-center gap-inline-gap rounded-pill border bg-surface-selected py-inset-tight pr-inset-tight pl-inset text-caption";
  return (
    <ul aria-label={t("composer.attachments")} className="flex flex-wrap gap-row-gap">
      {units.map((unit, index) => (
        <li key={`${unit.kind}:${unit.key}`} className={chip}>
          <AtSignIcon aria-hidden className="size-icon-sm" />
          {unit.label}
          <button
            type="button"
            className="rounded-pill p-inset-tight hover:bg-surface-hover"
            aria-label={t("composer.remove", { name: unit.label })}
            onClick={() => {
              onRemoveUnit(index);
            }}
          >
            <XIcon aria-hidden className="size-icon-sm" />
          </button>
        </li>
      ))}
      {images.map((image, index) => (
        <li key={`${image.name}:${String(index)}`} className={chip}>
          <ImageIcon aria-hidden className="size-icon-sm" />
          {image.name}
          <button
            type="button"
            className="rounded-pill p-inset-tight hover:bg-surface-hover"
            aria-label={t("composer.remove", { name: image.name })}
            onClick={() => {
              onRemoveImage(index);
            }}
          >
            <XIcon aria-hidden className="size-icon-sm" />
          </button>
        </li>
      ))}
    </ul>
  );
}
