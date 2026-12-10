import { cssVar, type TokenPath } from "@allied/tokens";

/** The frame's layout sizes, from the component tokens: widths in pixels, shares of the viewport width. */
export interface FrameSizes {
  readonly sidebarWidth: number;
  readonly sidebarMin: number;
  readonly sidebarMax: number;
  readonly sidebarRail: number;
  readonly panelMin: number;
  readonly panelFirstShare: number;
  readonly panelMaxShare: number;
  readonly centreMin: number;
}

const paths = {
  sidebarWidth: "component.sidebar.width",
  sidebarMin: "component.sidebar.min",
  sidebarMax: "component.sidebar.max",
  sidebarRail: "component.sidebar.rail",
  panelMin: "component.panel.min",
  panelFirstShare: "component.panel.first-share",
  panelMaxShare: "component.panel.max-share",
  centreMin: "component.centre.min",
} as const satisfies Record<keyof FrameSizes, TokenPath>;

/** The sizes as the token stylesheet sets them on `root`; a missing token is an error, never a guessed size. */
export function readFrameSizes(root: Element = document.documentElement): FrameSizes {
  const style = getComputedStyle(root);
  const read = (path: TokenPath): number => {
    const value = Number.parseFloat(style.getPropertyValue(cssVar[path]));
    if (Number.isNaN(value)) {
      throw new TypeError(`The token ${path} is not set; the token stylesheet is missing.`);
    }
    return value;
  };
  return Object.fromEntries(
    Object.entries(paths).map(([key, path]) => [key, read(path)]),
  ) as unknown as FrameSizes;
}
