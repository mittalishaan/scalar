import type { NormalizedAssignment } from "@/types/domain";

export const isGradedAssignment = (assignment: NormalizedAssignment): boolean =>
  assignment.submission?.workflowState === "graded" ||
  assignment.submission?.score !== null && assignment.submission?.score !== undefined;

const timestamp = (value: string | null | undefined): number | null => {
  if (!value) return null;
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : null;
};

export const gradedAssignmentsNewestFirst = (assignments: NormalizedAssignment[]): NormalizedAssignment[] =>
  assignments
    .filter(isGradedAssignment)
    .sort((a, b) => {
      const aTime = timestamp(a.submission?.gradedAt) ?? timestamp(a.dueAt) ?? 0;
      const bTime = timestamp(b.submission?.gradedAt) ?? timestamp(b.dueAt) ?? 0;
      return bTime - aTime || a.name.localeCompare(b.name);
    });

export const remainingAssignmentsUpcomingFirst = (
  assignments: NormalizedAssignment[],
  now = new Date(),
): NormalizedAssignment[] => {
  const nowTime = now.getTime();
  return assignments
    .filter((assignment) => !isGradedAssignment(assignment))
    .sort((a, b) => {
      const aTime = timestamp(a.dueAt);
      const bTime = timestamp(b.dueAt);
      const aGroup = aTime === null ? 2 : aTime >= nowTime ? 0 : 1;
      const bGroup = bTime === null ? 2 : bTime >= nowTime ? 0 : 1;
      if (aGroup !== bGroup) return aGroup - bGroup;
      if (aTime === null || bTime === null) return a.name.localeCompare(b.name);
      return aGroup === 0 ? aTime - bTime : bTime - aTime;
    });
};
