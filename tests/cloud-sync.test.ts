import { describe, expect, it } from "vitest";

import type { NormalizedAssignment } from "@/types/domain";
import { cloudSafeAssignments } from "@/utils/cloud-snapshot";

const assignment: NormalizedAssignment = {
  id: "school:assignment:1",
  canvasId: "1",
  courseId: "school:course:2",
  canvasCourseId: "2",
  institutionId: "school",
  institutionName: "School",
  courseName: "Course",
  name: "Essay",
  description: "x".repeat(5_000),
  assignmentGroup: "Writing",
  dueAt: "2026-07-20T12:00:00Z",
  pointsPossible: 20,
  htmlUrl: "https://canvas.example.edu/courses/2/assignments/1",
  submission: {
    id: "school:submission:1",
    canvasId: "1",
    assignmentId: "school:assignment:1",
    courseId: "school:course:2",
    score: 18,
    grade: "18",
    workflowState: "graded",
    submittedAt: "2026-07-19T12:00:00Z",
    gradedAt: "2026-07-20T13:00:00Z",
    missing: false,
    late: false,
    excused: false,
    comments: [{ id: "comment", authorName: "Instructor", body: "Private feedback", createdAt: "2026-07-20T13:00:00Z" }],
  },
};

describe("Scalar cloud snapshot privacy", () => {
  it("bounds descriptions and excludes submission comments", () => {
    const [safe] = cloudSafeAssignments([assignment]);
    expect(safe?.description).toHaveLength(4_000);
    expect(safe?.submission?.comments).toEqual([]);
    expect(safe?.submission?.score).toBe(18);
  });
});
