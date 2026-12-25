import { useMemo } from "react";
import { useI18n } from "../../../i18n/i18n-context";
import type { TitleWords } from "../../model/process";

/** The words of the group titles in the reader's language. */
export function useTitleWords(): TitleWords {
  const { t } = useI18n();
  return useMemo(
    () => ({
      phrase: (category, tense) => t(`transcript.group.${category}.${tense}`),
      and: t("transcript.group.and"),
      etc: t("transcript.group.etc"),
      analysisDone: t("transcript.group.analysisDone"),
      analyzing: t("transcript.group.analyzing"),
      thinkingNext: t("transcript.group.thinkingNext"),
    }),
    [t],
  );
}
