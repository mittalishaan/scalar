import { describe, expect, it } from "vitest";

import type { NormalizedAssignment, NormalizedSubmission } from "@/types/domain";
import { gradedAssignmentsNewestFirst, remainingAssignmentsUpcomingFirst } from "@/utils/course-assignments";

const assignment = (
  id: string,
  dueAt: string | null,
  submission: Partial<NormalizedSubmission> | null = null,
): NormalizedAssignment => ({
  id: `school:assignment:${id}`,
  canvasId: id,
  courseId: "school:course:1",
  canvasCourseId: "1",
  institutionId: "school",
  institutionName: "School",
  courseName: "Course",
  name: id,
  description: "",
  assignmentGroup: null,
  dueAt,
  pointsPossible: 10,
  htmlUrl: "https://canvas.example.edu",
  submission: submission ? {
    id: `school:submission:${id}`,
    canvasId: id,
    assignmentId: `school:assignment:${id}`,
    courseId: "school:course:1",
    score: null,
    grade: null,
    workflowState: "unsubmitted",
    submittedAt: null,
    gradedAt: null,
    missing: false,
    late: false,
    excused: false,
    comments: [],
    ...submission,
  } : null,
});

describe("Scalar course assignment tabs", () => {
  it("orders graded work by the newest graded date", () => {
    const items = gradedAssignmentsNewestFirst([
      assignment("older", "2026-07-01T12:00:00Z", { workflowState: "graded", score: 9, gradedAt: "2026-07-02T12:00:00Z" }),
      assignment("newer", "2026-06-01T12:00:00Z", { workflowState: "graded", score: 8, gradedAt: "2026-07-10T12:00:00Z" }),
    ]);
    expect(items.map((item) => item.canvasId)).toEqual(["newer", "older"]);
  });

  it("shows future work first, then recent overdue work, then undated work", () => {
    const items = remainingAssignmentsUpcomingFirst([
      assignment("undated", null),
      assignment("old-overdue", "2026-07-01T12:00:00Z"),
      assignment("next", "2026-07-13T12:00:00Z"),
      assignment("later", "2026-07-20T12:00:00Z"),
      assignment("recent-overdue", "2026-07-11T12:00:00Z"),
    ], new Date("2026-07-12T12:00:00Z"));
    expect(items.map((item) => item.canvasId)).toEqual([
      "next",
      "later",
      "recent-overdue",
      "old-overdue",
      "undated",
    ]);
  });
});
