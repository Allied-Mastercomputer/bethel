import { describe, expect, it } from "vitest";
import type { SettingLayer } from "../../../wire";
import { targetLayer } from "./target";

const layer = (id: string, writable = true): SettingLayer => ({
  id,
  title: id,
  path: null,
  writable,
  trusted: true,
  note: null,
  revision: "1",
});
const layers = [layer("defaults", false), layer("user"), layer("project"), layer("local")];
const all = ["user", "project", "local"];

describe("targetLayer", () => {
  it("writes a workspace's settings to its home, over what the machine says", () => {
    expect(targetLayer({ layer: null, layers: all, writable: true }, layers, "project")?.id).toBe("project");
    expect(targetLayer({ layer: "user", layers: all, writable: true }, layers, "project")?.id).toBe("project");
  });

  it("writes where a later layer holds the setting, which would win", () => {
    expect(targetLayer({ layer: "local", layers: all, writable: true }, layers, "project")?.id).toBe("local");
  });

  it("falls back to a layer that may hold it", () => {
    expect(targetLayer({ layer: null, layers: ["user"], writable: true }, layers, "project")?.id).toBe("user");
    expect(targetLayer({ layer: "local", layers: all, writable: true }, layers, undefined)?.id).toBe("local");
  });

  it("writes nothing the host keeps to the file", () => {
    expect(targetLayer({ layer: "user", layers: all, writable: false }, layers, "project")).toBeUndefined();
  });
});
