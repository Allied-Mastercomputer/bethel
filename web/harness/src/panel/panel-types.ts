import type { LucideIcon } from "lucide-react";
import { createElement, type ComponentType, type ReactNode } from "react";
import type { I18nContextValue } from "../i18n/i18n-context";
import type { PanelTab } from "./panel-state";

/** The translate function the titles use. */
export type Translate = I18nContextValue["t"];

/**
 * A kind of tab the right panel opens (a chapter, a file, an outline, a run): how its parameter reads from and writes
 * to the address, its title, its icon and its view. The view takes its parameters as props only, so the same view
 * renders in the panel and on a page.
 */
export interface PanelTabKind<P> {
  /** Lower kebab case; the address names the tab by it. */
  readonly kind: string;
  readonly icon: LucideIcon;
  /** The parameters from the address text; null for text this kind does not read. */
  readonly parse: (param: string) => P | null;
  readonly format: (params: P) => string;
  readonly title: (params: P, t: Translate) => string;
  readonly View: ComponentType<{ readonly params: P }>;
}

/** A tab kind with its parameter type hidden, as the registry holds it. */
export interface RegisteredPanelKind {
  readonly kind: string;
  readonly icon: LucideIcon;
  /** The tab's title; null when the parameter does not parse. */
  readonly title: (param: string, t: Translate) => string | null;
  /** The tab's view; null when the parameter does not parse. */
  readonly render: (param: string) => ReactNode;
  /** Whether the parameter parses. */
  readonly reads: (param: string) => boolean;
}

/** A tab kind as the registry holds it. */
export function registerPanelKind<P>(kind: PanelTabKind<P>): RegisteredPanelKind {
  return {
    kind: kind.kind,
    icon: kind.icon,
    title: (param, t) => {
      const params = kind.parse(param);
      return params === null ? null : kind.title(params, t);
    },
    render: (param) => {
      const params = kind.parse(param);
      return params === null ? null : createElement(kind.View, { params });
    },
    reads: (param) => kind.parse(param) !== null,
  };
}

/** A parameter of the form `head/rest` (a book and a path, say) split at its first slash; null without one. */
export function splitParam(param: string): readonly [string, string] | null {
  const slash = param.indexOf("/");
  return slash <= 0 || slash === param.length - 1
    ? null
    : [param.slice(0, slash), param.slice(slash + 1)];
}

/** The tab of `kind` with these parameters, ready for `usePanel().open`. */
export function panelTab<P>(kind: PanelTabKind<P>, params: P): PanelTab {
  return { kind: kind.kind, param: kind.format(params) };
}
