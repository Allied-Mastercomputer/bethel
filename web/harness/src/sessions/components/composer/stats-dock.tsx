import type { SessionUsage } from "../../../wire";
import { ActivityIcon, GaugeIcon } from "lucide-react";
import { useI18n } from "../../../i18n/i18n-context";
import { formatCost, formatTokens } from "../../../lib/format";
import { Button } from "@allied/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@allied/ui/dialog";
import { Progress } from "@allied/ui/progress";
import type { Activity } from "../../model/stats";

/** The cache hit share of a session's input; null before any input. */
function cacheHit(usage: SessionUsage): number | null {
  const cached = usage.total.tokens.cache_read;
  const read = usage.total.tokens.input + cached;
  return read === 0 ? null : Math.round((cached / read) * 100);
}

/**
 * The statistics dock under the composer: activity (turns, steps, output speed) and usage (tokens, cache hit, cost,
 * context), each a compact control that opens a dialog closing on Escape or an outside press.
 */
export function StatsDock({
  activity,
  usage,
}: {
  readonly activity: Activity;
  readonly usage: SessionUsage | null;
}) {
  const { t, language } = useI18n();
  const speed = activity.speed === null ? null : Math.round(activity.speed);
  const hit = usage === null ? null : cacheHit(usage);
  const context = usage?.context ?? null;
  const percent = context === null ? null : Math.round((context.used / context.limit) * 100);
  return (
    <div className="flex flex-wrap items-center justify-end gap-inline-gap text-caption text-muted-foreground">
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="ghost" size="sm">
            <ActivityIcon aria-hidden />
            <span className="sr-only">{t("dock.activity")}: </span>
            {speed === null ? t("dock.noSpeed") : t("dock.speed", { speed })}
          </Button>
        </DialogTrigger>
        <DialogContent closeLabel={t("overlay.close")} aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{t("dock.activity")}</DialogTitle>
          </DialogHeader>
          <dl className="grid grid-cols-[1fr_auto] gap-x-section-gap gap-y-inline-gap text-body">
            <dt className="text-muted-foreground">{t("dock.turns")}</dt>
            <dd className="tabular-nums">{activity.turns}</dd>
            <dt className="text-muted-foreground">{t("dock.steps")}</dt>
            <dd className="tabular-nums">{activity.steps}</dd>
            <dt className="text-muted-foreground">{t("dock.speedLabel")}</dt>
            <dd className="tabular-nums">
              {speed === null ? t("dock.noSpeed") : t("dock.speed", { speed })}
            </dd>
          </dl>
        </DialogContent>
      </Dialog>
      {usage !== null && (
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm">
              <GaugeIcon aria-hidden />
              <span className="sr-only">{t("usage.open")}: </span>
              {percent === null ? t("usage.unknown") : t("usage.percent", { percent })}
              {hit !== null && `${t("list.separator")}${t("dock.cache", { hit })}`}
            </Button>
          </DialogTrigger>
          <DialogContent closeLabel={t("overlay.close")} aria-describedby={undefined}>
            <DialogHeader>
              <DialogTitle>{t("usage.title")}</DialogTitle>
            </DialogHeader>
            {context !== null && percent !== null && (
              <div className="flex flex-col gap-inline-gap">
                <Progress value={percent} aria-label={t("usage.context")} />
                <p className="text-caption text-muted-foreground">
                  {t("usage.contextLine", {
                    used: formatTokens(context.used, language),
                    limit: formatTokens(context.limit, language),
                  })}
                </p>
              </div>
            )}
            <dl className="grid grid-cols-[1fr_auto] gap-x-section-gap gap-y-inline-gap text-body">
              <dt className="text-muted-foreground">{t("usage.input")}</dt>
              <dd className="tabular-nums">{formatTokens(usage.total.tokens.input, language)}</dd>
              <dt className="text-muted-foreground">{t("usage.output")}</dt>
              <dd className="tabular-nums">{formatTokens(usage.total.tokens.output, language)}</dd>
              <dt className="text-muted-foreground">{t("usage.cache")}</dt>
              <dd className="tabular-nums">{hit === null ? "0%" : `${String(hit)}%`}</dd>
              <dt className="text-muted-foreground">{t("usage.cost")}</dt>
              <dd className="tabular-nums">
                {usage.total.cost_micros === null
                  ? t("usage.unpriced")
                  : formatCost(usage.total.cost_micros, language)}
              </dd>
              <dt className="text-muted-foreground">{t("usage.turns")}</dt>
              <dd className="tabular-nums">{usage.turns.length}</dd>
            </dl>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
