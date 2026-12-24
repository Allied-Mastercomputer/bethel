import { describe, expect, it } from "vitest";
import { newSessionPath, startWorkspace } from "./new-session";

describe("where a conversation starts", () => {
    it("is the workspace the address names, over the open one", () => {
        expect(startWorkspace("notes", "handbook")).toBe("notes");
        expect(startWorkspace(null, "handbook")).toBe("handbook");
        expect(startWorkspace(null, undefined)).toBeNull();
    });

    it("is no workspace when the address says so", () => {
        const search = newSessionPath(null).split("?")[1];
        expect(startWorkspace(new URLSearchParams(search).get("workspace"), "handbook")).toBeNull();
    });
});
