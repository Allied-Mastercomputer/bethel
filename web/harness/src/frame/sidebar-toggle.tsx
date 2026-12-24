import { IconButton } from "@allied/ui/icon-button";
import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react";
import { useI18n } from "../i18n/i18n-context";

/** Collapses the sidebar to the rail, and expands it again. */
export function SidebarToggle({
  rail,
  onToggle,
  className,
}: {
  readonly rail: boolean;
  readonly onToggle: () => void;
  readonly className?: string;
}) {
  const { t } = useI18n();
  const Icon = rail ? PanelLeftOpenIcon : PanelLeftCloseIcon;
  return (
    <IconButton label={t(rail ? "sidebar.expand" : "sidebar.collapse")} className={className} onClick={onToggle}>
      <Icon aria-hidden />
    </IconButton>
  );
}
