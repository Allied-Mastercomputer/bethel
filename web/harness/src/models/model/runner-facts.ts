import type { RunnerFact } from "@allied/ui/web/settings-parts";
import type { RunnerKind, RunnerRow, RunnerSettingContent } from "../../wire";

/** The words a runner's facts are told in. */
export interface FactWords {
  readonly yes: string;
  readonly no: string;
  readonly needsTrust: string;
  /** The name of the setting for how many runs go at once. */
  readonly limit: string;
}

const written = (value: RunnerSettingContent, words: FactWords): string => {
  switch (value.kind) {
    case "text":
      return value.text;
    case "flag":
      return value.on ? words.yes : words.no;
    case "list":
      return value.items.join(", ");
  }
};

/** The settings of a runner as its card shows them, each with its layer and whether it needs trust. */
export function runnerFacts(
  runner: RunnerRow,
  kind: RunnerKind | undefined,
  layerName: (id: string) => string,
  words: FactWords,
): readonly RunnerFact[] {
  const settings = runner.settings.map((setting) => ({
    name: setting.key,
    value: written(setting.value, words),
    layer: layerName(setting.layer),
    warning: kind?.settings.find((info) => info.key === setting.key)?.needs_trust === true ? words.needsTrust : undefined,
  }));
  return runner.max_concurrent === null
    ? settings
    : [...settings, { name: words.limit, value: String(runner.max_concurrent) }];
}