import type { RunnerChange, RunnerKind, RunnerRow, RunnerSettingContent, RunnerSettingInfo } from "../wire";

/** What the runner form holds: every value as the text of its field. */
export interface RunnerDraft {
  readonly id: string;
  readonly kind: string;
  /** The model of each alias; an empty text for none. */
  readonly models: Readonly<Record<string, string>>;
  /** The value of each setting; a flag as "true" or "false", a list as one item per line, an empty text for none. */
  readonly settings: Readonly<Record<string, string>>;
  readonly maxConcurrent: string;
}

/** A value of the API as the text of its field. */
export function contentText(content: RunnerSettingContent): string {
  switch (content.kind) {
    case "text":
      return content.text;
    case "flag":
      return String(content.on);
    case "list":
      return content.items.join("\n");
  }
}

/** The text of a field as the value `info` takes. */
function content(info: RunnerSettingInfo, text: string): RunnerSettingContent {
  switch (info.shape.kind) {
    case "flag":
      return { kind: "flag", on: text === "true" };
    case "list":
      return { kind: "list", items: text.split("\n").map((line) => line.trim()).filter((line) => line !== "") };
    default:
      return { kind: "text", text: text.trim() };
  }
}

/** The form of `runner` as it is now, or an empty one of `kind`. */
export function draftOf(kind: string, runner?: RunnerRow): RunnerDraft {
  return {
    id: runner?.id ?? "",
    kind: runner?.kind ?? kind,
    models: Object.fromEntries((runner?.models ?? []).map((m) => [m.alias, m.model])),
    settings: Object.fromEntries((runner?.settings ?? []).map((s) => [s.key, contentText(s.value)])),
    maxConcurrent: runner?.max_concurrent == null ? "" : String(runner.max_concurrent),
  };
}

/** A runner's name the host takes. */
export function isRunnerName(id: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id);
}

/** Whether every setting the kind cannot do without has a value. */
export function isComplete(kind: RunnerKind | undefined, draft: RunnerDraft): boolean {
  return (kind?.settings ?? []).every(
    (info) => !info.required || !info.writable || (draft.settings[info.key] ?? "").trim() !== "",
  );
}

/**
 * What to send for `after`: only the values that differ from `before`. A field emptied is taken out of the layer, so
 * the value below holds again. A setting the client may not write is never sent.
 */
export function changeOf(kind: RunnerKind | undefined, before: RunnerDraft, after: RunnerDraft): RunnerChange {
  const reset: string[] = [];
  const models: { alias: string; model: string }[] = [];
  for (const [alias, text] of Object.entries(after.models)) {
    const model = text.trim();
    if (model === (before.models[alias] ?? "")) {
      continue;
    }
    if (model === "") {
      reset.push(`models.${alias}`);
    } else {
      models.push({ alias, model });
    }
  }
  const settings: { key: string; value: RunnerSettingContent }[] = [];
  for (const info of (kind?.settings ?? []).filter((s) => s.writable)) {
    const text = after.settings[info.key] ?? "";
    if (text === (before.settings[info.key] ?? "")) {
      continue;
    }
    if (text.trim() === "") {
      reset.push(info.key);
    } else {
      settings.push({ key: info.key, value: content(info, text) });
    }
  }
  const limit = after.maxConcurrent.trim();
  const limited = limit !== before.maxConcurrent;
  if (limited && limit === "") {
    reset.push("max_concurrent");
  }
  return {
    ...(before.id === "" ? { kind: after.kind } : {}),
    ...(models.length === 0 ? {} : { models }),
    ...(settings.length === 0 ? {} : { settings }),
    ...(limited && limit !== "" ? { max_concurrent: Number(limit) } : {}),
    ...(reset.length === 0 ? {} : { reset }),
  };
}
