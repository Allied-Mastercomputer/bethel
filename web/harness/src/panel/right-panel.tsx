import { Maximize2Icon, Minimize2Icon, PanelRightCloseIcon, XIcon } from "lucide-react";
import { useId, useRef, type KeyboardEvent } from "react";
import { useI18n } from "../i18n/i18n-context";
import { cn } from "@allied/ui/cn";
import { IconButton } from "@allied/ui/icon-button";
import { usePanelKinds } from "./panel-registry";
import { tabId } from "./panel-state";
import { usePanel } from "./use-panel";

/**
 * The right panel's content: the tab strip (tabs, then the presentation and hide controls; only the tabs shrink) and
 * the active tab's view, or an empty state. The frame around it decides its width and whether it is fullscreen.
 */
export function RightPanel({
  fullscreen,
  canLeaveFullscreen,
  onToggleFullscreen,
}: {
  readonly fullscreen: boolean;
  /** False where the panel can only be fullscreen (narrow screens). */
  readonly canLeaveFullscreen: boolean;
  readonly onToggleFullscreen: () => void;
}) {
  const { t } = useI18n();
  const kinds = usePanelKinds();
  const panel = usePanel();
  const base = useId();
  const strip = useRef<HTMLDivElement>(null);
  const { tabs, active } = panel.state;
  const current = tabs[active];

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const next = tabs[(active + step + tabs.length) % tabs.length];
    if (step === 0 || next === undefined) {
      return;
    }
    event.preventDefault();
    panel.focus(tabId(next));
    strip.current?.querySelectorAll<HTMLElement>("[role=tab]")[tabs.indexOf(next)]?.focus();
  };

  return (
    <section aria-label={t("panel.label")} className="flex h-full min-w-0 flex-col bg-background">
      <div className="flex h-14 shrink-0 items-center gap-1 border-b px-2">
        <div
          ref={strip}
          role="tablist"
          aria-label={t("panel.tabs")}
          className="flex min-w-0 flex-1 gap-1 overflow-x-auto"
        >
          {tabs.map((tab, index) => {
            const kind = kinds.get(tab.kind);
            const title = kind?.title(tab.param, t) ?? tab.param;
            const Icon = kind?.icon;
            const selected = index === active;
            return (
              <div
                key={tabId(tab)}
                className={cn(
                  "flex max-w-56 min-w-0 shrink items-center rounded-control",
                  selected ? "bg-surface-active" : "[@media(hover:hover)]:hover:bg-accent",
                )}
              >
                <button
                  type="button"
                  role="tab"
                  id={`${base}-tab-${String(index)}`}
                  aria-selected={selected}
                  aria-controls={`${base}-body`}
                  tabIndex={selected ? 0 : -1}
                  onKeyDown={onKeyDown}
                  className="flex h-8 min-w-0 items-center gap-1.5 pl-2 text-label outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-4 [&_svg]:shrink-0"
                  onClick={() => {
                    panel.focus(tabId(tab));
                  }}
                >
                  {Icon && <Icon aria-hidden />}
                  <span className="truncate">{title}</span>
                </button>
                <IconButton
                  label={t("panel.closeTab", { title })}
                  className="size-7"
                  onClick={() => {
                    panel.close(tabId(tab));
                  }}
                >
                  <XIcon aria-hidden />
                </IconButton>
              </div>
            );
          })}
        </div>
        {canLeaveFullscreen && (
          <IconButton
            label={fullscreen ? t("panel.exitFullscreen") : t("panel.fullscreen")}
            onClick={onToggleFullscreen}
          >
            {fullscreen ? <Minimize2Icon aria-hidden /> : <Maximize2Icon aria-hidden />}
          </IconButton>
        )}
        <IconButton label={t("panel.hide")} onClick={panel.hide}>
          <PanelRightCloseIcon aria-hidden />
        </IconButton>
      </div>
      {current === undefined ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
          <p className="text-label">{t("panel.empty")}</p>
          <p className="max-w-72 text-caption text-muted-foreground">{t("panel.emptyHint")}</p>
        </div>
      ) : (
        <div
          role="tabpanel"
          id={`${base}-body`}
          aria-labelledby={`${base}-tab-${String(active)}`}
          className="min-h-0 flex-1 overflow-auto"
        >
          {kinds.get(current.kind)?.render(current.param)}
        </div>
      )}
    </section>
  );
}
