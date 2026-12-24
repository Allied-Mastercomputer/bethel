import { useId } from "react";
import { useThemeName } from "./theme-name";

/** The colours a theme is known by, as it paints them itself. */
function ThemeSwatch({ theme }: { readonly theme: string }) {
  return (
    <span
      aria-hidden
      data-theme={theme}
      className="flex items-center gap-inline-gap rounded-control border border-line-subtle bg-surface-ground p-inset"
    >
      <span className="size-icon rounded-pill bg-accent-default" />
      <span className="size-icon rounded-pill bg-text-primary" />
      <span className="size-icon rounded-pill bg-status-success-fg" />
      <span className="size-icon rounded-pill bg-status-waiting-fg" />
    </span>
  );
}

/** The themes as tiles, each painted in its own colours, of which one is chosen. */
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
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-row-gap sm:grid-cols-4">
      {themes.map((theme) => (
        <label
          key={theme}
          className="flex cursor-pointer flex-col gap-row-gap rounded-control-lg border border-line-subtle p-inset-wide text-label-13 text-text-secondary transition-colors ease-fade hover:bg-surface-hover has-checked:border-line-focus has-checked:text-text-primary has-focus-visible:outline-2 has-focus-visible:outline-line-focus"
        >
          <input
            type="radio"
            name={name}
            value={theme}
            checked={theme === value}
            onChange={() => {
              onChange(theme);
            }}
            className="sr-only"
          />
          <ThemeSwatch theme={theme} />
          {themeName(theme)}
        </label>
      ))}
    </div>
  );
}
