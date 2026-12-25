import { SidebarItem } from "@allied/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@allied/ui/tooltip";
import { cn } from "@allied/ui/cn";
import { focusRing } from "@allied/ui/styles";
import type { LucideIcon } from "lucide-react";
import { useId } from "react";
import { NavLink, useMatch } from "react-router";
import { useI18n } from "../i18n/i18n-context";

/** An address as the router compares it: each part decoded, but for a slash inside a part. */
const asMatched = (to: string) =>
  to
    .split("/")
    .map((part) => decodeURIComponent(part).replaceAll("/", "%2F"))
    .join("/");

/**
 * One link of a sidebar: its icon and label, and how many things wait behind it. On the rail only the icon shows,
 * with the label as its tooltip.
 */
export function NavEntry({
  to,
  end = false,
  label,
  icon: Icon,
  count = 0,
  rail,
  onNavigate,
}: {
  readonly to: string;
  readonly end?: boolean | undefined;
  readonly label: string;
  readonly icon: LucideIcon;
  readonly count?: number;
  readonly rail: boolean;
  readonly onNavigate?: (() => void) | undefined;
}) {
  const { t } = useI18n();
  const waiting = useId();
  const active = useMatch({ path: asMatched(to), end }) !== null;
  const describedBy = count > 0 ? waiting : undefined;
  const description = count > 0 && (
    <span id={waiting} hidden>
      {t("sidebar.waiting", { count })}
    </span>
  );
  if (!rail) {
    return (
      <>
        <SidebarItem asChild active={active} icon={Icon} trailing={count > 0 ? <span aria-hidden>{count}</span> : undefined}>
          <NavLink to={to} end={end} onClick={onNavigate} aria-describedby={describedBy}>
            {label}
          </NavLink>
        </SidebarItem>
        {description}
      </>
    );
  }
  return (
    <li>
      <Tooltip>
        <TooltipTrigger asChild>
          <NavLink
            to={to}
            end={end}
            onClick={onNavigate}
            aria-describedby={describedBy}
            className={cn(
              focusRing,
              "relative flex h-control-height items-center justify-center rounded-control transition-colors ease-fade hover:bg-surface-hover hover:text-text-primary aria-[current=page]:bg-surface-selected aria-[current=page]:text-text-primary",
            )}
          >
            <Icon aria-hidden className="size-icon shrink-0" />
            <span className="sr-only">{label}</span>
            {count > 0 && (
              <span aria-hidden className="absolute top-inset-tight right-inset-tight text-label-12 text-text-link tabular-nums">
                {count}
              </span>
            )}
          </NavLink>
        </TooltipTrigger>
        <TooltipContent side="right">{label}</TooltipContent>
      </Tooltip>
      {description}
    </li>
  );
}
