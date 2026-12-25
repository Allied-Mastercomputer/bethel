import { SidebarItem } from "@allied/ui/web/sidebar";
import type { LucideIcon } from "lucide-react";
import { useId } from "react";
import { Link, useMatch } from "react-router";
import { useI18n } from "../i18n/i18n-context";

/** An address as the router compares it: each part decoded, but for a slash inside a part. */
const asMatched = (to: string) =>
  to
    .split("/")
    .map((part) => decodeURIComponent(part).replaceAll("/", "%2F"))
    .join("/");

/** One link of a sidebar: its icon and label, and how many things wait behind it. */
export function NavEntry({
  to,
  end = false,
  label,
  icon,
  count = 0,
  onNavigate,
}: {
  readonly to: string;
  readonly end?: boolean | undefined;
  readonly label: string;
  readonly icon: LucideIcon;
  readonly count?: number;
  readonly onNavigate?: (() => void) | undefined;
}) {
  const { t } = useI18n();
  const waiting = useId();
  const active = useMatch({ path: asMatched(to), end }) !== null;
  const counted = count > 0;
  return (
    <>
      <SidebarItem asChild active={active} icon={icon} {...(counted ? { count } : {})}>
        <Link
          to={to}
          onClick={onNavigate}
          aria-label={label}
          aria-describedby={counted ? waiting : undefined}
        >
          {label}
        </Link>
      </SidebarItem>
      {counted && (
        <span id={waiting} hidden>
          {t("sidebar.waiting", { count })}
        </span>
      )}
    </>
  );
}