import { cn } from "@allied/ui/cn";

/** One completion: what is inserted, and the line under it. */
export interface Suggestion {
  readonly key: string;
  readonly label: string;
  readonly detail: string;
}

/** The completions above the composer; the composer moves the selection with the keyboard. */
export function SuggestionList({
  id,
  label,
  items,
  selected,
  onPick,
}: {
  readonly id: string;
  readonly label: string;
  readonly items: readonly Suggestion[];
  readonly selected: number;
  readonly onPick: (index: number) => void;
}) {
  return (
    <div
      id={id}
      role="listbox"
      aria-label={label}
      className="max-h-menu-max-height overflow-y-auto rounded-overlay border bg-surface-overlay p-inset-tight shadow-popover"
    >
      {items.map((item, index) => (
        <div
          key={item.key}
          id={`${id}-${String(index)}`}
          role="option"
          tabIndex={-1}
          aria-selected={index === selected}
          className={cn(
            "flex cursor-default flex-col rounded-control px-item-padding-x py-item-padding-y",
            index === selected && "bg-surface-hover text-text-primary",
          )}
          onMouseDown={(event) => {
            event.preventDefault();
            onPick(index);
          }}
        >
          <span className="text-body">{item.label}</span>
          <span className="text-caption text-text-tertiary">{item.detail}</span>
        </div>
      ))}
    </div>
  );
}
