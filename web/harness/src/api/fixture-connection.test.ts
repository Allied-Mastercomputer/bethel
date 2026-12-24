import { describe, expect, it } from "vitest";
import { methodFixtures, streamFixtures } from "../../fixtures";
import { METHODS } from "../gen/methods";
import { bestExample, fixtureConnection, type Fixtures } from "./fixture-connection";

const fixtures: Fixtures = {
  kinds: METHODS,
  methods: methodFixtures as unknown as Fixtures["methods"],
  streams: streamFixtures as unknown as Fixtures["streams"],
};

describe("bestExample", () => {
  const examples = [
    { args: {}, result: "any" },
    { args: { session: "s2" }, result: "s2" },
    { args: { session: "s2", limit: 1 }, result: "s2, one" },
  ];

  it("takes the example the call covers with the most fields", () => {
    expect(bestExample(examples, { session: "s2", limit: 1 })?.result).toBe("s2, one");
    expect(bestExample(examples, { session: "s2" })?.result).toBe("s2");
  });

  it("falls back to the first example", () => {
    expect(bestExample(examples, { session: "s7" })?.result).toBe("any");
  });
});

describe("fixtureConnection", () => {
  it("answers a method from its fixture", async () => {
    const connection = fixtureConnection(fixtures);
    const list = (await connection.client.call("harness/session/list" as never, {} as never)) as unknown as {
      items: { info: { title: string } }[];
    };
    expect(list.items.length).toBeGreaterThan(0);
  });

  it("replays a stream's first script and stays at its state", async () => {
    const connection = fixtureConnection(fixtures, "reconnecting");
    const items: unknown[] = [];
    connection.mux.follow("harness/session/follow" as never, {} as never, {
      onItem: (item: unknown) => items.push(item),
    } as never);
    await Promise.resolve();
    expect(items.length).toBeGreaterThan(0);
    expect(connection.status.get()).toBe("reconnecting");
  });
});
