import { describe, expect, it } from "vitest";
import { methodFixtures } from "../../../fixtures/index";
import type { Streams } from "../../wire";
import { costOfOne, foldRun, modelsUsed, runBlocks, type Run } from "./run";

const example = methodFixtures["harness/run/get"].examples.find(({ name }) => name === "waiting");
const run = (example?.result as unknown as { ok: Run }).ok;
type Item = Streams["harness/run/follow"]["item"];

describe("foldRun", () => {
  it("replaces what changed and leaves the rest", () => {
    const head = { ...run.entry.head, status: "running" as const, waits_for: null };
    const [first] = run.steps;
    const step = { ...first, step: { ...first?.step, note: "changed" } };
    const items = [
      { type: "snapshot", run },
      { type: "head", head },
      { type: "step", step },
      { type: "output", step: "2-check", text: "…" },
    ] as unknown as Item[];
    const now = foldRun(items);
    expect(now?.entry.head.status).toBe("running");
    expect(now?.steps).toHaveLength(run.steps.length);
    expect(now?.steps[0]?.step.note).toBe("changed");
  });

  it("is nothing where there is no run", () => {
    expect(foldRun([{ type: "snapshot", run: null }] as Item[])).toBeNull();
  });
});

describe("runBlocks", () => {
  it("opens the part the run waits at and keeps the others closed", () => {
    expect(runBlocks(run).map(({ state, steps }) => [state, steps.length])).toEqual([
      ["done", 0],
      ["waiting", 2],
      ["pending", 0],
    ]);
  });

  it("shows the steps alone where none belongs to a part", () => {
    const steps = run.steps.map((view) => ({ ...view, step: { ...view.step, unit: null } }));
    expect(runBlocks({ ...run, steps })).toMatchObject([{ title: null, state: "waiting", steps }]);
  });
});

it("tells what a part costs and which models ran", () => {
  expect(costOfOne(run)).toBe(250_000);
  expect(modelsUsed(run)).toEqual([
    { title: "Write", model: "medium" },
    { title: "Check", model: "medium" },
  ]);
});
