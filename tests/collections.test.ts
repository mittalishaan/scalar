import { describe, expect, it } from "vitest";

import { uniqueById } from "@/utils/collections";

describe("Scalar collection identity", () => {
  it("collapses duplicate Canvas objects before React renders a keyed list", () => {
    const items = uniqueById([
      { id: "scalar:assignment:42", name: "Older cached value" },
      { id: "scalar:assignment:42", name: "Fresh Canvas value" },
      { id: "scalar:assignment:43", name: "Another assignment" },
    ]);

    expect(items).toHaveLength(2);
    expect(items[0]?.name).toBe("Fresh Canvas value");
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
  });
});
