import { describe, expect, it } from "vitest";

import { normalizeAssignment, normalizeCourse } from "@/lib/canvas/normalize";
import type { CanvasConnection } from "@/types/domain";

const connection: CanvasConnection = {
  institutionId: "west-valley",
  institutionName: "West Valley College",
  canvasBaseUrl: "https://wvm.instructure.com",
  tokenStorageKey: "test-secure-store-key",
};

describe("Scalar Canvas normalization", () => {
  it("uses only Canvas-provided grade fields", () => {
    const course = normalizeCourse(
      {
        id: 9,
        name: "Scalar Fixture Seminar",
        course_code: "TRCE 9",
        enrollments: [{ type: "StudentEnrollment", grades: { current_score: 87.25, current_grade: null } }],
      },
      connection,
    );
    expect(course.grade.currentScore).toBe(87.25);
    expect(course.grade.currentGrade).toBeNull();
    expect(course.grade.isHidden).toBe(false);
  });

  it("marks totals hidden when Canvas omits grade data", () => {
    const course = normalizeCourse({ id: 10, name: "Scalar Fixture Studio" }, connection);
    expect(course.grade.currentScore).toBeNull();
    expect(course.grade.currentGrade).toBeNull();
    expect(course.grade.isHidden).toBe(true);
  });

  it("reads the computed grade fields returned by include total_scores", () => {
    const course = normalizeCourse(
      {
        id: 11,
        name: "Scalar Fixture Practicum",
        enrollments: [
          {
            type: "StudentEnrollment",
            computed_current_score: 91.75,
            computed_current_grade: "A-",
          },
        ],
      },
      connection,
    );
    expect(course.grade.currentScore).toBe(91.75);
    expect(course.grade.currentGrade).toBe("A-");
    expect(course.grade.isHidden).toBe(false);
  });

  it("uses planner titles when Canvas omits the assignment name", () => {
    const assignment = normalizeAssignment(
      { id: 12, course_id: 11, title: "Unit 3 Content Questions", points_possible: 20 },
      connection,
    );
    expect(assignment.name).toBe("Unit 3 Content Questions");
  });
});
