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
    expect(readPrefs({})).toEqual({ proseSize: "normal" });
  });

  it("reads an invalid value as its default without rewriting it", () => {
    const storage = memory({
      "harness.prefs": JSON.stringify({ proseSize: "huge" }),
    });
    const store = createPrefsStore(storage);
    expect(store.get("proseSize")).toBe("normal");
    expect(JSON.parse(storage.data.get("harness.prefs") ?? "")).toEqual({ proseSize: "huge" });
  });

  it("reads broken JSON as the defaults", () => {
    const store = createPrefsStore(memory({ "harness.prefs": "{" }));
    expect(store.get("proseSize")).toBe("normal");
  });

  it("writes a set value and tells the subscribers", () => {
    const storage = memory();
    const store = createPrefsStore(storage);
    let calls = 0;
    const stop = store.subscribe(() => {
      calls += 1;
    });
    store.set("proseSize", "large");
    stop();
    expect(store.get("proseSize")).toBe("large");
    expect(calls).toBe(1);
    expect(JSON.parse(storage.data.get("harness.prefs") ?? "")).toEqual({ proseSize: "large" });
  });
});
