import { useEffect, type RefObject } from "react";

const taken = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

/**
 * Brings the card of `part` into view, and keeps it there while the cards above it are still filling, until the
 * person scrolls or does anything else on the page.
 */
export function usePartInView(content: RefObject<HTMLElement | null>, part: string): void {
  useEffect(() => {
    const root = content.current;
    if (root === null) {
      return;
    }
    const show = () => {
      root.querySelector(`[data-part="${CSS.escape(part)}"]`)?.scrollIntoView({ block: "start" });
    };
    const size = new ResizeObserver(show);
    const stop = () => {
      size.disconnect();
      for (const event of taken) {
        window.removeEventListener(event, stop);
      }
    };
    show();
    size.observe(root);
    for (const event of taken) {
      window.addEventListener(event, stop);
    }
    return stop;
  }, [content, part]);
}
