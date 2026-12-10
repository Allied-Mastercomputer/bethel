import { describe, expect, it } from "vitest";
import { harnessCatalogs as catalogs } from "./catalogs";
import { en } from "./en";
import { format, placeholdersOf, type MessageKey } from "./messages";

describe("format", () => {
  it("fills placeholders", () => {
    expect(format("Chapter {n} of {book}", { n: 3, book: "Ember" })).toBe("Chapter 3 of Ember");
  });

  it("keeps a placeholder that has no value", () => {
    expect(format("Session {id}")).toBe("Session {id}");
  });
});

describe("catalogs", () => {
  const keys = Object.keys(en) as (keyof typeof en & MessageKey)[];

  it.each(Object.entries(catalogs))(
    "%s has the English placeholders in every message",
    (_, messages) => {
      for (const key of keys) {
        expect(placeholdersOf(messages[key]).sort(), key).toEqual(placeholdersOf(en[key]).sort());
      }
    },
  );
});
