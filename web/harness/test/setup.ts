import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import tokensCss from "@allied/tokens/tokens.css?inline";

/**
 * The token stylesheet's root custom properties, so code that reads them (the frame sizes) sees the real values;
 * jsdom does not cascade custom properties from style sheets, so they go on the root element's style.
 */
const rootBlock = /:root[^{]*\{([^}]*)\}/.exec(tokensCss)?.[1] ?? "";
for (const [, name = "", value = ""] of rootBlock.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
  document.documentElement.style.setProperty(name, value.trim());
}

/** A whole page takes longer than the usual second to show while the machine builds beside the tests. */
configure({ asyncUtilTimeout: 4000 });

afterEach(() => {
  cleanup();
  localStorage.clear();
});

/** jsdom has no layout, so nothing is ever resized; the command list observes sizes. */
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  },
);

/** jsdom does not scroll; the transcript's follow-the-latest scroll is a no-op in tests. */
Element.prototype.scrollIntoView = vi.fn();

/** jsdom has no `matchMedia`; every query reports no match unless a test stubs it. */
vi.stubGlobal(
  "matchMedia",
  vi.fn((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
);
