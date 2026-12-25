import { useId } from "react";
import { useThemeName } from "./theme-name";

/** The app in miniature, painted in the theme's own colours: its sidebar, its page and a button on it. */
function ThemePreview({ theme }: { readonly theme: string }) {
  return (
    <span
      aria-hidden
      data-theme={theme}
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

/** The themes as small previews of the app, of which one is chosen. */
export function ThemePicker({
  label,
  themes,
  value,
  onChange,
}: {
  readonly label: string;
  readonly themes: readonly string[];
  readonly value: string;
  readonly onChange: (theme: string) => void;
}) {
  const name = useId();
  const themeName = useThemeName();
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-stack-gap sm:grid-cols-4">
      {themes.map((theme) => (
        <label
          key={theme}
          className="flex min-w-0 cursor-pointer flex-col gap-inset text-label-13 text-text-primary"
        >
          <input
            type="radio"
            name={name}
            value={theme}
            checked={theme === value}
            onChange={() => {
              onChange(theme);
            }}
            className="peer sr-only"
          />
          <ThemePreview theme={theme} />
          {themeName(theme)}
        </label>
      ))}
    </div>
  );
}