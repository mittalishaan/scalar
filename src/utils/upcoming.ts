import type { NormalizedAssignment } from "@/types/domain";

export const nextDueAssignment = (
  assignments: NormalizedAssignment[],
  canvasCourseId: string,
  now = new Date(),
): NormalizedAssignment | null => {
  const nowTime = now.getTime();
  return assignments
    .filter((assignment) => {
      if (assignment.canvasCourseId !== canvasCourseId || !assignment.dueAt) return false;
      const dueTime = new Date(assignment.dueAt).getTime();
      return Number.isFinite(dueTime) && dueTime >= nowTime;
    })
    .sort((a, b) => new Date(a.dueAt!).getTime() - new Date(b.dueAt!).getTime())[0] ?? null;
};
