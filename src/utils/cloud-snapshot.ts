import type { NormalizedAssignment } from "@/types/domain";

export const cloudSafeAssignments = (assignments: NormalizedAssignment[]): NormalizedAssignment[] =>
  JSON.parse(JSON.stringify(assignments.map((assignment) => ({
    ...assignment,
    description: assignment.description.slice(0, 4_000),
    submission: assignment.submission ? { ...assignment.submission, comments: [] } : null,
  })))) as NormalizedAssignment[];
