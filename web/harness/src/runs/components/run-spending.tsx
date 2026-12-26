import { Progress } from "@allied/ui/progress";
import { useI18n } from "../../i18n/i18n-context";
import { formatCost, formatCount } from "../../lib/format";
import type { Run } from "../model/run";

/** What a run used of each limit it stops at; without a limit, what it used in all. */
export function RunSpending({ limits }: { readonly limits: Run["limits"] }) {
  const { t, language } = useI18n();
  const set = limits.filter(({ cap }) => cap !== null);
  const shown = set.length > 0 ? set : limits.slice(0, 1);
  return shown.map(({ id, title, counts, cap, used }) => {
    const amount = (n: number) => (counts === "money_micros" ? formatCost(n, language) : formatCount(n, language));
    return cap === null && used === null ? null : (
      <div key={id} className="flex flex-col gap-row-gap">
        {shown.length > 1 && <span className="text-copy-14 text-text-primary">{title}</span>}
        {cap !== null && used !== null && (
          <Progress value={cap === 0 ? 100 : Math.min(100, (used / cap) * 100)} aria-label={t("runs.used", { title })} />
        )}
        <span className="flex justify-between text-label-12 text-text-secondary">
          <span>{used !== null && t("runs.spent", { amount: amount(used) })}</span>
          <span>{cap !== null && t("runs.cap", { amount: amount(cap) })}</span>
        </span>
      </div>
    );
  });
}
