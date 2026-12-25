import { Breadcrumbs } from "@allied/ui/web/breadcrumbs";
import { createContext, useContext, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { createPath, useNavigate, useResolvedPath, type To } from "react-router";
import { useI18n } from "../i18n/i18n-context";

/** The header's place for the open page's breadcrumbs; null until the header is drawn. */
export const CrumbSlotContext = createContext<HTMLElement | null>(null);

/** One step of the way to a page; the last one is the page itself and needs no `to`. */
export interface PageCrumb {
  readonly label: string;
  /** An absolute path. */
  readonly to?: string;
}

/** A click that asks for a new tab or window stays the browser's. */
const isPlain = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** Where the open page sits in the workspace, shown in the frame's header; nothing outside the app frame. */
export function PageCrumbs({ crumbs }: { readonly crumbs: readonly PageCrumb[] }) {
  const { t } = useI18n();
  const slot = useContext(CrumbSlotContext);
  const navigate = useNavigate();
  const root = createPath(useResolvedPath("/" satisfies To));
  if (slot === null) {
    return null;
  }
  const items = crumbs.map(({ label, to }) =>
    to === undefined
      ? { label }
      : {
          label,
          href: `${root.replace(/\/$/, "")}${to}`,
          onClick: (event: MouseEvent) => {
            if (isPlain(event)) {
              event.preventDefault();
              void navigate(to);
            }
          },
        },
  );
  return createPortal(<Breadcrumbs label={t("nav.crumbs")} items={items} />, slot);
}