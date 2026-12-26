import type { Result, Streams } from "../../wire";

/** One run whole, as the app's API tells it. */
export type Run = NonNullable<Result<"harness/run/get">>;
type FollowItem = Streams["harness/run/follow"]["item"];
type RunUnit = Run["units"][number];
export type RunStepView = Run["steps"][number];
export type StepState = RunUnit["status"];

const put = <T>(list: readonly T[], item: T, idOf: (one: T) => string): T[] => {
  const at = list.findIndex((one) => idOf(one) === idOf(item));
  return at < 0 ? [...list, item] : list.with(at, item);
};

/** The run as of the last of `items`: a snapshot, then whole values that each take the place of the one before. */
export function foldRun(items: readonly FollowItem[]): Run | null {
  let run: Run | null = null;
  for (const item of items) {
    if (item.type === "snapshot") {
      run = item.run;
    } else if (run !== null) {
      run = changed(run, item);
    }
  }
  return run;
}

function changed(run: Run, item: Exclude<FollowItem, { type: "snapshot" }>): Run {
  switch (item.type) {
    case "head":
      return { ...run, entry: { ...run.entry, head: item.head } };
    case "unit":
      return { ...run, units: put(run.units, item.unit, ({ id }) => id) };
    case "step":
      return { ...run, steps: put(run.steps, item.step, ({ step }) => step.id) };
    case "limits":
      return { ...run, limits: item.limits };
    case "ways":
      return { ...run, ways: item.ways };
    case "own":
      return { ...run, own: item.own };
    default:
      return run;
  }
}

/** A part of what a run works on, with its steps where a person looks for them. */
export interface RunBlock {
  readonly id: string;
  /** The unit's name; null for the steps that are about no single one. */
  readonly title: string | null;
  readonly state: StepState;
  /** The steps shown under it: those of the part the run is at, waits at or failed at; none for the others. */
  readonly steps: readonly RunStepView[];
}

const open: readonly StepState[] = ["running", "waiting", "failed"];

/**
 * The parts of a run in order. The part a run stopped at waits, whatever its own steps say; where no step belongs to a
 * part, the steps stand alone.
 */
export function runBlocks({ entry: { head }, units, steps }: Run): readonly RunBlock[] {
  const loose = steps.filter(({ step }) => step.unit === null);
  const whole: RunBlock = { id: "", title: null, state: stateOf(head.status), steps: loose };
  if (steps.length > 0 && loose.length === steps.length) {
    return [whole];
  }
  const current = steps.find(({ step }) => step.id === head.step)?.step.unit ?? null;
  const blocks = units.map(({ id, title, status }): RunBlock => {
    const state = id === current && head.status === "waiting" ? "waiting" : status;
    const own = steps.filter(({ step }) => step.unit === id);
    return { id, title, state, steps: id === current || open.includes(state) ? own : [] };
  });
  return loose.length > 0 ? [...blocks, whole] : blocks;
}

function stateOf(status: Run["entry"]["head"]["status"]): StepState {
  switch (status) {
    case "queued":
      return "pending";
    case "running":
    case "waiting":
    case "done":
      return status;
    default:
      return "failed";
  }
}

/** What a finished part cost on average, in millionths; null before one is finished or priced. */
export function costOfOne({ units, steps }: Run): number | null {
  const done = units.filter(({ status }) => status === "done").map(({ id }) => id);
  const priced = steps.filter(({ step }) => step.unit !== null && done.includes(step.unit) && step.cost_micros !== null);
  return priced.length === 0
    ? null
    : priced.reduce((sum, { step }) => sum + (step.cost_micros ?? 0), 0) / done.length;
}

/** The model each kind of step ran on, in the order they first ran. */
export function modelsUsed({ steps }: Run): readonly { readonly title: string; readonly model: string }[] {
  const used = new Map<string, { title: string; model: string }>();
  for (const { step } of steps) {
    if (step.model !== null) {
      used.set(`${step.title} ${step.model}`, { title: step.title, model: step.model });
    }
  }
  return [...used.values()];
}
