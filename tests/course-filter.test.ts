import { describe, expect, it } from "vitest";

import type { NormalizedCourse } from "@/types/domain";
import { isMeaningfulCourse } from "@/utils/course-filter";

const course = (name: string, hidden = true): NormalizedCourse => ({
  id: `scalar:course:${name}`,
  canvasId: name,
  institutionId: "scalar",
  institutionName: "Scalar College",
  name,
  code: name,
  instructorName: null,
  startAt: null,
  endAt: null,
  workflowState: "current",
  grade: { currentScore: hidden ? null : 94, currentGrade: hidden ? null : "A", finalScore: null, finalGrade: null, isHidden: hidden },
  pointsEarned: null,
  pointsPossible: null,
  nextAssignment: null,
  latestGradeUpdatedAt: null,
  lastSyncedAt: new Date(0).toISOString(),
});

describe("Scalar course filtering", () => {
  it("hides non-academic shells without grades", () => {
    expect(isMeaningfulCourse(course("Student Resources Orientation"))).toBe(false);
    expect(isMeaningfulCourse(course("STEM Resource Center"))).toBe(false);
    expect(isMeaningfulCourse(course("WVC Financial Aid"))).toBe(false);
    expect(isMeaningfulCourse(course("MC Health Services"))).toBe(false);
  });

  it("keeps academic courses and graded shells", () => {
    expect(isMeaningfulCourse(course("Calculus II"))).toBe(true);
    expect(isMeaningfulCourse(course("Student Resources Orientation", false))).toBe(true);
  });
});
