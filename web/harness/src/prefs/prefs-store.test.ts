import { describe, expect, it } from "vitest";
import { createPrefsStore, readPrefs } from "./prefs-store";

function memory(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

describe("prefs", () => {
  it("reads the defaults from an empty store", () => {
    expect(readPrefs({})).toEqual({
      workDetails: "standard",
      collapseTiming: "completion",
      foldedReplies: "all",
      proseSize: "normal",
    });
  });

  it("reads an invalid value as its default without rewriting it", () => {
    const storage = memory({
      "harness.prefs": JSON.stringify({ workDetails: "loud", foldedReplies: "final" }),
    });
    const store = createPrefsStore(storage);
    expect(store.get("workDetails")).toBe("standard");
    expect(store.get("foldedReplies")).toBe("final");
    expect(JSON.parse(storage.data.get("harness.prefs") ?? "")).toEqual({
      workDetails: "loud",
      foldedReplies: "final",
    });
  });

  it("reads broken JSON as the defaults", () => {
    const store = createPrefsStore(memory({ "harness.prefs": "{" }));
    expect(store.get("collapseTiming")).toBe("completion");
  });

  it("writes a set value and tells the subscribers", () => {
    const storage = memory();
    const store = createPrefsStore(storage);
    let calls = 0;
    const stop = store.subscribe(() => {
      calls += 1;
    });
    store.set("workDetails", "verbose");
    stop();
    expect(store.get("workDetails")).toBe("verbose");
    expect(calls).toBe(1);
    expect(JSON.parse(storage.data.get("harness.prefs") ?? "")).toEqual({ workDetails: "verbose" });
  });
});
