import { describe, expect, it } from "vitest";
import { slotList } from "./slot-list";

describe("slotList", () => {
  it("orders contributions by place, keeping the given order on ties", () => {
    const list = slotList(
      [
        { id: "b", order: 20 },
        { id: "a", order: 10 },
      ],
      [
        { id: "c", order: 10 },
        { id: "d", order: 0 },
      ],
    );
    expect(list.map((slot) => slot.id)).toEqual(["d", "a", "c", "b"]);
  });

  it("lets a later contribution replace an earlier one with the same id", () => {
    const list = slotList(
      [
        { id: "open", order: 10, label: "Open" },
        { id: "pin", order: 20, label: "Pin" },
      ],
      [{ id: "open", order: 30, label: "Open here" }],
    );
    expect(list.map((slot) => slot.label)).toEqual(["Pin", "Open here"]);
  });
});
