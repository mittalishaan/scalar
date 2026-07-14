import { describe, expect, it } from "vitest";

import { formatAssignmentPercentage, formatRelativeUpdate, wasUpdatedWithin } from "@/utils/format";

describe("Scalar grade formatting", () => {
  it("formats an assignment score as a percentage", () => {
    expect(formatAssignmentPercentage(10, 10)).toBe("100%");
    expect(formatAssignmentPercentage(15.88, 16)).toBe("99.3%");
  });

  it("does not invent a percentage when a grade is unavailable", () => {
    expect(formatAssignmentPercentage(null, 10)).toBeNull();
    expect(formatAssignmentPercentage(4, 0)).toBeNull();
    expect(formatAssignmentPercentage(4, 5, true)).toBeNull();
  });

  it("formats grade update times with seconds, minutes, hours, and days", () => {
    const now = Date.parse("2026-07-12T20:00:00.000Z");
    expect(formatRelativeUpdate("2026-07-12T19:59:48.000Z", now)).toBe("Updated 12s ago");
    expect(formatRelativeUpdate("2026-07-12T19:55:00.000Z", now)).toBe("Updated 5m ago");
    expect(formatRelativeUpdate("2026-07-12T17:00:00.000Z", now)).toBe("Updated 3h ago");
    expect(formatRelativeUpdate("2026-07-10T20:00:00.000Z", now)).toBe("Updated 2d ago");
  });

  it("marks only non-future updates from the last 24 hours as recent", () => {
    const now = Date.parse("2026-07-12T20:00:00.000Z");
    expect(wasUpdatedWithin("2026-07-11T20:00:00.000Z", undefined, now)).toBe(true);
    expect(wasUpdatedWithin("2026-07-11T19:59:59.999Z", undefined, now)).toBe(false);
    expect(wasUpdatedWithin("2026-07-12T20:00:01.000Z", undefined, now)).toBe(false);
  });
});
