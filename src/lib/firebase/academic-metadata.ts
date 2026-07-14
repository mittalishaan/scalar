import { httpsCallable } from "firebase/functions";

import { firebaseAuth, firebaseFunctions } from "@/lib/firebase/client";
import { conservativeAssignmentName, fallbackAcademicMetadata, resolveAssignmentKind } from "@/lib/intelligence/classifier";
import type { NormalizedAssignment, NormalizedCourse } from "@/types/domain";
import {
  assignmentKinds,
  courseSubjects,
  type AcademicMetadata,
  type AssignmentPresentation,
  type CoursePresentation,
} from "@/types/intelligence";

interface MetadataRequest {
  assignments: { id: string; name: string; courseName: string }[];
  courses: { id: string; name: string; code: string }[];
}

const validAssignments = (value: unknown): AssignmentPresentation[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (
      typeof item !== "object" ||
      item === null ||
      !("id" in item) ||
      !("cleanName" in item) ||
      !("kind" in item) ||
      typeof item.id !== "string" ||
      typeof item.cleanName !== "string" ||
      !assignmentKinds.includes(item.kind as never)
    ) return [];
    return [{ id: item.id, cleanName: item.cleanName.slice(0, 160), kind: item.kind as AssignmentPresentation["kind"] }];
  });
};

const validCourses = (value: unknown): CoursePresentation[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (
      typeof item !== "object" ||
      item === null ||
      !("id" in item) ||
      !("subject" in item) ||
      typeof item.id !== "string" ||
      !courseSubjects.includes(item.subject as never)
    ) return [];
    return [{ id: item.id, subject: item.subject as CoursePresentation["subject"] }];
  });
};

export const loadAcademicMetadata = async (
  assignments: NormalizedAssignment[],
  courses: NormalizedCourse[],
): Promise<AcademicMetadata> => {
  const fallback = fallbackAcademicMetadata(assignments, courses);
  if (!firebaseFunctions || !firebaseAuth?.currentUser || assignments.length + courses.length === 0) {
    return fallback;
  }
  try {
    const classify = httpsCallable<MetadataRequest, Omit<AcademicMetadata, "source">>(
      firebaseFunctions,
      "classifyAcademicMetadata",
    );
    const response = await classify({
      assignments: assignments.slice(0, 100).map((assignment) => ({
        id: assignment.id,
        name: assignment.name.slice(0, 200),
        courseName: assignment.courseName.slice(0, 160),
      })),
      courses: courses.slice(0, 30).map((course) => ({
        id: course.id,
        name: course.name.slice(0, 160),
        code: course.code.slice(0, 80),
      })),
    });
    const aiAssignments = validAssignments(response.data.assignments);
    const aiCourses = validCourses(response.data.courses);
    const originalAssignmentById = new Map<string, string>(assignments.map((item) => [item.id, item.name]));
    const assignmentMap = new Map(aiAssignments.map((item) => {
      const original = originalAssignmentById.get(item.id);
      return [
        item.id,
        original
          ? {
              ...item,
              cleanName: conservativeAssignmentName(original, item.cleanName),
              kind: resolveAssignmentKind(original, item.kind),
            }
          : item,
      ];
    }));
    const courseMap = new Map(aiCourses.map((item) => [item.id, item]));
    return {
      assignments: fallback.assignments.map((item) => assignmentMap.get(item.id) ?? item),
      courses: fallback.courses.map((item) => courseMap.get(item.id) ?? item),
      source: "ai",
    };
  } catch {
    return fallback;
  }
};
