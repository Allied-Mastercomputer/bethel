import { useId } from "react";
import { useI18n } from "../i18n/i18n-context";
import type { Mode } from "./settings";
import { useThemeName } from "./theme-name";

/** A theme in one of its two modes. */
interface Look {
  readonly theme: string;
  readonly mode: "dark" | "light";
}

/** The app in miniature, painted in the theme's own colours: its sidebar, its page and a button on it. */
function ThemePreview({ theme, mode }: Look) {
  return (
    <span
      aria-hidden
      data-theme={theme}
      data-mode={mode}
      className="grid aspect-2/1 grid-cols-4 gap-inline-gap rounded-control-lg bg-surface-sunken p-inset shadow-small peer-checked:outline-2 peer-checked:outline-accent-default peer-focus-visible:outline-2 peer-focus-visible:outline-line-focus"
    >
      <span className="grid content-start gap-inline-gap pt-inset-tight">
        <span className="h-inset-tight rounded-check bg-text-secondary opacity-60" />
        <span className="mr-row-gap h-inset-tight rounded-check bg-text-secondary opacity-40" />
      </span>
      <span className="col-span-3 flex flex-col gap-inline-gap rounded-check border border-line-subtle bg-surface-ground p-inset">
        <span className="mr-panel-padding h-inset-tight rounded-check bg-text-primary opacity-80" />
        <span className="mr-row-gap h-inset-tight rounded-check bg-text-secondary opacity-50" />
        <span className="mt-auto h-indicator w-icon-sm self-end rounded-check bg-accent-default" />
      </span>
    </span>
  );
}

/** Every theme, dark and light, as a small preview of the app; one is chosen. */
export function ThemePicker({
  label,
  themes,
  value,
  onChange,
}: {
  readonly label: string;
  readonly themes: readonly string[];
  readonly value: { readonly theme: string; readonly mode: Mode };
  readonly onChange: (look: Look) => void;
}) {
  const { t } = useI18n();
  const name = useId();
  const themeName = useThemeName();
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-stack-gap sm:grid-cols-4">
      {themes
        .flatMap((theme): readonly Look[] => [
          { theme, mode: "dark" },
          { theme, mode: "light" },
        ])
        .map(({ theme, mode }) => (
          <label
            key={`${theme} ${mode}`}
            className="flex min-w-0 cursor-pointer flex-col gap-inset text-label-13 text-text-primary"
          >
            <input
              type="radio"
              name={name}
              value={`${theme} ${mode}`}
              checked={theme === value.theme && mode === value.mode}
              onChange={() => {
                onChange({ theme, mode });
              }}
              className="peer sr-only"
            />
            <ThemePreview theme={theme} mode={mode} />
            {t(`appearance.look.${mode}`, { theme: themeName(theme) })}
          </label>
        ))}
    </div>
  );
}
