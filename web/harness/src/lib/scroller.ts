/**
 * The element that scrolls the page `element` is in: the app frame's main column (`data-scroller`), or the document
 * outside a frame.
 */
export function scrollerOf(element: Element | null): Element {
  return element?.closest("[data-scroller]") ?? document.scrollingElement ?? document.documentElement;
}

/** Runs `listener` whenever `scroller` scrolls, until the returned function is called. */
export function onScrollOf(scroller: Element, listener: () => void): () => void {
  // the document's own scroll is told to the window, not to its element
  const target = scroller === document.scrollingElement || scroller === document.documentElement ? window : scroller;
  target.addEventListener("scroll", listener, { passive: true });
  return () => {
    target.removeEventListener("scroll", listener);
  };
}
