import { describe, expect, it } from "vitest";

import { canvasIdFromGlobal, globalCanvasId } from "@/utils/ids";

describe("Scalar global Canvas IDs", () => {
  it("prevents overlapping institution IDs from colliding", () => {
    const first = globalCanvasId("west-valley", "assignment", 301);
    const second = globalCanvasId("foothill", "assignment", 301);
    expect(first).not.toBe(second);
    expect(canvasIdFromGlobal(first)).toBe("301");
  });
});
