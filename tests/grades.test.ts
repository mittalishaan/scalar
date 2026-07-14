import { describe, expect, it } from "vitest";

import type { NormalizedAssignment } from "@/types/domain";
import { assignmentCategorySummaries, displayedLetterGrade, estimatedGradeHistory, latestAssignmentGradeUpdatedAt, latestIsoTimestamp, letterGradeForScore, requiredFinalPoints } from "@/utils/grades";

const assignment = (
  id: string,
  dueAt: string,
  score: number,
  possible: number,
  group: string,
  gradedAt: string | null = dueAt,
): NormalizedAssignment => ({
  id: `scalar:assignment:${id}`,
  canvasId: id,
  courseId: "scalar:course:1",
  canvasCourseId: "1",
  institutionId: "scalar",
  institutionName: "Scalar College",
  courseName: "Scalar Course",
  name: id,
  description: "",
  assignmentGroup: group,
  assignmentGroupWeight: group === "Exams" ? 60 : 40,
  dueAt,
  pointsPossible: possible,
  htmlUrl: "https://example.com",
  submission: {
    id: `scalar:submission:${id}`,
    canvasId: id,
    assignmentId: `scalar:assignment:${id}`,
    courseId: "scalar:course:1",
    score,
    grade: String(score),
    workflowState: "graded",
    submittedAt: dueAt,
    gradedAt,
    missing: false,
    late: false,
    excused: false,
    comments: [],
  },
});

describe("Scalar grade estimates", () => {
  const assignments = [
    assignment("quiz", "2026-01-10T12:00:00.000Z", 8, 10, "Homework"),
    assignment("exam", "2026-02-10T12:00:00.000Z", 45, 50, "Exams"),
  ];

  it("backfills a cumulative grade curve on Canvas graded dates", () => {
    const history = estimatedGradeHistory(assignments, 91.7);
    expect(history).toHaveLength(3);
    expect(history[0]!.score).toBe(80);
    expect(history[1]!.score).toBeCloseTo(88.33, 1);
    expect(history[2]!.score).toBe(91.7);
  });

  it("sorts by graded date and falls back to the due date when it is missing", () => {
    const history = estimatedGradeHistory([
      assignment("graded-later", "2026-01-01T12:00:00.000Z", 10, 10, "Homework", "2026-02-10T12:00:00.000Z"),
      assignment("graded-first", "2026-01-10T12:00:00.000Z", 0, 10, "Homework", "2026-01-15T12:00:00.000Z"),
      assignment("due-fallback", "2026-01-20T12:00:00.000Z", 5, 10, "Homework", null),
    ], null);

    expect(history.map((point) => point.recordedAt)).toEqual([
      "2026-01-15T12:00:00.000Z",
      "2026-01-20T12:00:00.000Z",
      "2026-02-10T12:00:00.000Z",
    ]);
    expect(history.map((point) => point.score)).toEqual([0, 25, 50]);
  });

  it("finds the most recent valid Canvas grading timestamp", () => {
    const items = [
      assignment("first", "2026-01-01T12:00:00.000Z", 10, 10, "Homework", "2026-03-01T12:00:00.000Z"),
      assignment("latest", "2026-01-02T12:00:00.000Z", 10, 10, "Homework", "2026-03-04T12:00:00.000Z"),
      assignment("fallback-only", "2026-04-01T12:00:00.000Z", 10, 10, "Homework", null),
    ];
    expect(latestAssignmentGradeUpdatedAt(items)).toBe("2026-03-04T12:00:00.000Z");
    expect(latestIsoTimestamp(["invalid", null, "2026-03-02T12:00:00.000Z"])).toBe("2026-03-02T12:00:00.000Z");
  });

  it("summarizes Canvas assignment groups", () => {
    const categories = assignmentCategorySummaries(assignments);
    expect(categories.find((item) => item.name === "Exams")?.percent).toBe(90);
    expect(categories.find((item) => item.name === "Exams")?.weight).toBe(60);
  });

  it("calculates the needed remaining score", () => {
    expect(requiredFinalPoints(80, 100, 20, 75)).toEqual({ points: 10, percent: 50 });
  });

  it("computes a standard letter only when Canvas does not provide one", () => {
    expect(letterGradeForScore(99.3)).toBe("A");
    expect(letterGradeForScore(89.9)).toBe("B");
    expect(letterGradeForScore(79.9)).toBe("C");
    expect(letterGradeForScore(69.9)).toBe("D");
    expect(letterGradeForScore(59.9)).toBe("F");
    expect(displayedLetterGrade("A-", 95)).toBe("A-");
    expect(displayedLetterGrade(null, 99.3)).toBe("A");
  });
});
