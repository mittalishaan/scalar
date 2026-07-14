import { describe, expect, it } from "vitest";

import { preferUsableSyncResult } from "@/utils/sync-result";

const result = (items: number[], status: "up-to-date" | "offline") => ({
  items,
  status,
  failedInstitutions: status === "offline" ? ["institution"] : [],
});

describe("Scalar synchronized data precedence", () => {
  it("keeps populated cached data when a live refresh is offline", () => {
    expect(preferUsableSyncResult(result([1], "offline"), result([2], "up-to-date")))
      .toEqual(result([2], "up-to-date"));
  });

  it("uses refreshed data after a successful live update", () => {
    expect(preferUsableSyncResult(result([1], "up-to-date"), result([2], "up-to-date")))
      .toEqual(result([1], "up-to-date"));
  });

  it("reports offline only when no usable cache exists", () => {
    expect(preferUsableSyncResult(result([], "offline"), undefined))
      .toEqual(result([], "offline"));
  });
});
