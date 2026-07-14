import { describe, expect, it } from "vitest";

import {
  cleanAssignmentName,
  conservativeAssignmentName,
  inferAssignmentKind,
  inferCourseSubject,
  resolveAssignmentKind,
} from "@/lib/intelligence/classifier";
import { uniqueById } from "@/utils/collections";

describe("Scalar academic metadata", () => {
  it("preserves the original Canvas assignment name", () => {
    expect(cleanAssignmentName("[Week 4] - HOMEWORK: Projectile Motion")).toBe("[Week 4] - HOMEWORK: Projectile Motion");
    expect(cleanAssignmentName("MATH-004AA-51235")).toBe("MATH-004AA-51235");
    expect(cleanAssignmentName("Unit 3 Exam")).toBe("Unit 3 Exam");
    expect(cleanAssignmentName("Unit 3 Content Questions")).toBe("Unit 3 Content Questions");
  });

  it("rejects AI assignment-name paraphrasing", () => {
    expect(conservativeAssignmentName("[Week 4] - MATH-004AA Practice Problems", "MATH-004AA Practice Problems"))
      .toBe("[Week 4] - MATH-004AA Practice Problems");
    expect(conservativeAssignmentName("MATH-004AA Practice Problems", "Math Practice"))
      .toBe("MATH-004AA Practice Problems");
    expect(conservativeAssignmentName("HOMEWORK: Chapter 2 Problems", "Chapter 2 Problems"))
      .toBe("HOMEWORK: Chapter 2 Problems");
  });

  it("classifies common assignment and course categories", () => {
    expect(inferAssignmentKind("Chapter 7 Quiz")).toBe("quiz");
    expect(inferAssignmentKind("quizmagnetismD")).toBe("quiz");
    expect(inferAssignmentKind("pquiz")).toBe("quiz");
    expect(inferAssignmentKind("Unit3QuizMagnetism")).toBe("quiz");
    expect(inferAssignmentKind("Momentum Lab Report")).toBe("lab");
    expect(inferAssignmentKind("Unit 3 Content Questions")).toBe("homework");
    expect(inferCourseSubject("General Physics", "PHYS 004A")).toBe("physics");
  });

  it("prefers explicit Canvas title signals over an uncertain AI suggestion", () => {
    expect(resolveAssignmentKind("quizmagnetismD", "other")).toBe("quiz");
    expect(resolveAssignmentKind("Chapter 4", "reading")).toBe("reading");
  });

  it("removes duplicate Canvas objects before rendering lists", () => {
    expect(uniqueById([{ id: "assignment-1", value: 1 }, { id: "assignment-1", value: 2 }])).toEqual([
      { id: "assignment-1", value: 2 },
    ]);
  });
});
