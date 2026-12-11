import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");

function modules(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return name === "gen" ? [] : modules(path);
    }
    return /\.(tsx?|css)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [relative(root, path)] : [];
  });
}

describe("the package's exports", () => {
  // a stylesheet keeps its extension in its export: it is imported by its file name
  it("name every module and stylesheet under its path", () => {
    const { exports } = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
      exports: Record<string, string>;
    };
    const expected = Object.fromEntries(
      modules(join(root, "src")).map((path) => [
        `./${path.replace(/^src\//, "").replace(/\.tsx?$/, "")}`,
        `./${path}`,
      ]),
    );
    const { "./gen": gen, "./fixtures": fixtures, ...rest } = exports;
    expect(gen).toBe("./src/gen/index.ts");
    expect(fixtures).toBe("./fixtures/index.ts");
    expect(rest).toEqual(expected);
  });
});
