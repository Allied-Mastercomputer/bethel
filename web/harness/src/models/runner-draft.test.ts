import { describe, expect, it } from "vitest";
import type { RunnerKind, RunnerRow } from "../wire";
import { changeOf, draftOf, isComplete, isRunnerName } from "./runner-draft";

const setting = (key: string, shape: RunnerKind["settings"][number]["shape"], writable = true, required = false) => ({
  key,
  about: "",
  shape,
  required,
  writable,
  needs_trust: false,
});
const kind: RunnerKind = {
  kind: "api",
  title: "API key",
  about: "",
  effort: true,
  uses: ["chat"],
  settings: [
    setting("key_env", { kind: "variable" }, true, true),
    setting("cached", { kind: "flag" }),
    setting("rows", { kind: "list" }),
    setting("executable", { kind: "path" }, false),
  ],
};
const row: RunnerRow = {
  id: "provider",
  kind: "api",
  layers: ["user"],
  models: [{ alias: "agent", model: "chat-1", layer: "user" }],
  offers: ["chat-1"],
  max_concurrent: 2,
  settings: [{ key: "key_env", value: { kind: "text", text: "KEY" }, layer: "user" }],
  key: { variable: "KEY", set: true },
  uses: ["chat"],
  health: { state: "ready", detail: null },
  routed: [],
};

describe("the runner form", () => {
  it("sends nothing when nothing changed", () => {
    expect(changeOf(kind, draftOf("api", row), draftOf("api", row))).toEqual({});
  });

  it("sends a new runner with its kind and only the values given", () => {
    const empty = draftOf("api");
    const draft = {
      ...empty,
      id: "provider",
      models: { agent: " chat-1 ", main: "" },
      settings: { key_env: "KEY", cached: "true", rows: "one\n\n two " },
    };
    expect(changeOf(kind, empty, draft)).toEqual({
      kind: "api",
      models: [{ alias: "agent", model: "chat-1" }],
      settings: [
        { key: "key_env", value: { kind: "text", text: "KEY" } },
        { key: "cached", value: { kind: "flag", on: true } },
        { key: "rows", value: { kind: "list", items: ["one", "two"] } },
      ],
    });
  });

  it("takes an emptied value out of the layer", () => {
    const before = draftOf("api", row);
    const after = { ...before, models: { agent: "" }, settings: { key_env: "" }, maxConcurrent: "" };
    expect(changeOf(kind, before, after)).toEqual({ reset: ["models.agent", "key_env", "max_concurrent"] });
  });

  it("never sends a setting that is changed in the file only", () => {
    const before = draftOf("api", row);
    expect(changeOf(kind, before, { ...before, settings: { ...before.settings, executable: "/tmp/x" } })).toEqual({});
  });

  it("knows what the host would refuse", () => {
    expect(["local", "a.b-c_1"].every(isRunnerName)).toBe(true);
    expect(["", "-x", "a b", "a/b"].some(isRunnerName)).toBe(false);
    expect(isComplete(kind, draftOf("api"))).toBe(false);
    expect(isComplete(kind, draftOf("api", row))).toBe(true);
  });
});
