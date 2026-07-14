import { describe, expect, it } from "vitest";

import type { NormalizedAssignment } from "@/types/domain";
import { nextDueAssignment } from "@/utils/upcoming";

const assignment = (id: string, courseId: string, dueAt: string | null): NormalizedAssignment => ({
  id: `school:assignment:${id}`,
  canvasId: id,
  courseId: `school:course:${courseId}`,
  canvasCourseId: courseId,
  institutionId: "school",
  institutionName: "School",
  courseName: "Course",
  name: `Assignment ${id}`,
  description: "",
  assignmentGroup: null,
  dueAt,
  pointsPossible: 10,
  htmlUrl: "https://canvas.example.edu",
  submission: null,
});

describe("Scalar next assignment selection", () => {
  it("ignores past, undated, and other-course work", () => {
    const next = nextDueAssignment([
      assignment("past", "1", "2026-07-11T20:00:00Z"),
      assignment("undated", "1", null),
      assignment("other", "2", "2026-07-13T20:00:00Z"),
      assignment("later", "1", "2026-07-15T20:00:00Z"),
      assignment("next", "1", "2026-07-13T20:00:00Z"),
    ], "1", new Date("2026-07-12T20:00:00Z"));

    expect(next?.canvasId).toBe("next");
  });
});
