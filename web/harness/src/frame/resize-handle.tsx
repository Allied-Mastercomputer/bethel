import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@allied/ui/cn";

const STEP = 16;

/**
 * A vertical drag handle on a column's edge. `edge` is the side of the column it sits on: dragging away from the
 * column widens it. Arrow keys move it by 16 px. `onResize` runs while it moves, `onCommit` when it stops.
 */
export function ResizeHandle({
  label,
  value,
  min,
  max,
  edge,
  onResize,
  onCommit,
}: {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly edge: "start" | "end";
  readonly onResize: (width: number) => void;
  readonly onCommit: () => void;
}) {
  const drag = useRef<{ readonly x: number; readonly width: number } | null>(null);
  const toWidth = (dx: number) => Math.min(Math.max(value + (edge === "end" ? dx : -dx), min), max);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, width: value };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (start === null) {
      return;
    }
    const dx = event.clientX - start.x;
    onResize(Math.min(Math.max(start.width + (edge === "end" ? dx : -dx), min), max));
  };
  const onPointerUp = () => {
    if (drag.current !== null) {
      drag.current = null;
      onCommit();
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const dx = event.key === "ArrowRight" ? STEP : event.key === "ArrowLeft" ? -STEP : 0;
    if (dx !== 0) {
      event.preventDefault();
      onResize(toWidth(dx));
      onCommit();
    }
  };

  return (
    // A focusable separator is the ARIA window splitter: a widget that takes pointer and arrow keys.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={Math.round(value)}
      aria-valuemin={min}
      aria-valuemax={Math.round(max)}
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className={cn(
        "[@media(hover:hover)]:hover:after:bg-border-strong absolute inset-y-0 z-10 w-indicator cursor-col-resize touch-none outline-none after:absolute after:inset-y-0 after:left-inset-tight/2 after:w-hairline-width after:-translate-x-1/2 after:transition-colors focus-visible:after:w-bar focus-visible:after:bg-ring",
        edge === "end" ? "-right-inset-tight" : "-left-inset-tight",
      )}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
    />
  );
}
