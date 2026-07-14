import type { NormalizedAssignment } from "@/types/domain";

export interface EstimatedGradePoint {
  id: string;
  score: number;
  recordedAt: string;
}

export interface AssignmentCategorySummary {
  name: string;
  earned: number;
  possible: number;
  percent: number | null;
  weight: number | null;
  assignmentCount: number;
}

export const letterGradeForScore = (score: number | null): string | null => {
  if (score === null || !Number.isFinite(score)) return null;
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
};

export const displayedLetterGrade = (assignedGrade: string | null, score: number | null): string | null =>
  assignedGrade?.trim() || letterGradeForScore(score);

export const latestIsoTimestamp = (
  values: Array<string | null | undefined>,
): string | null => {
  const latest = values.reduce<{ value: string; time: number } | null>((result, value) => {
    if (!value) return result;
    const time = new Date(value).getTime();
    if (!Number.isFinite(time) || result && result.time >= time) return result;
    return { value, time };
  }, null);
  return latest?.value ?? null;
};

export const latestAssignmentGradeUpdatedAt = (
  assignments: NormalizedAssignment[],
): string | null => latestIsoTimestamp(assignments.map((assignment) => assignment.submission?.gradedAt));

const gradedAssignments = (assignments: NormalizedAssignment[]) =>
  assignments.filter((assignment) =>
    assignment.submission?.score !== null &&
    assignment.submission?.score !== undefined &&
    !assignment.submission.excused &&
    assignment.pointsPossible !== null &&
    assignment.pointsPossible > 0,
  );

export const estimatedGradeHistory = (
  assignments: NormalizedAssignment[],
  currentScore: number | null,
): EstimatedGradePoint[] => {
  const dated = gradedAssignments(assignments)
    .map((assignment) => ({
      assignment,
      recordedAt: assignment.submission?.gradedAt ?? assignment.dueAt,
    }))
    .filter((item): item is { assignment: NormalizedAssignment; recordedAt: string } =>
      typeof item.recordedAt === "string" && Number.isFinite(new Date(item.recordedAt).getTime()),
    )
    .sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime());
  let earned = 0;
  let possible = 0;
  const byDay = new Map<string, EstimatedGradePoint>();
  for (const { assignment, recordedAt } of dated) {
    earned += assignment.submission!.score!;
    possible += assignment.pointsPossible!;
    const day = recordedAt.slice(0, 10);
    byDay.set(day, {
      id: `estimated-${day}`,
      score: (earned / possible) * 100,
      recordedAt,
    });
  }
  const points = [...byDay.values()];
  if (currentScore !== null && Number.isFinite(currentScore)) {
    const last = points.at(-1);
    if (!last || Math.abs(last.score - currentScore) >= 0.05) {
      points.push({ id: "current-canvas-total", score: currentScore, recordedAt: new Date().toISOString() });
    }
  }
  return points;
};

export const assignmentCategorySummaries = (
  assignments: NormalizedAssignment[],
): AssignmentCategorySummary[] => {
  const categories = new Map<string, AssignmentCategorySummary>();
  for (const assignment of gradedAssignments(assignments)) {
    const name = assignment.assignmentGroup?.trim() || "Assignments";
    const existing = categories.get(name) ?? {
      name,
      earned: 0,
      possible: 0,
      percent: null,
      weight: assignment.assignmentGroupWeight ?? null,
      assignmentCount: 0,
    };
    existing.earned += assignment.submission!.score!;
    existing.possible += assignment.pointsPossible!;
    existing.assignmentCount += 1;
    if (existing.weight === null && assignment.assignmentGroupWeight !== undefined) {
      existing.weight = assignment.assignmentGroupWeight ?? null;
    }
    existing.percent = existing.possible > 0 ? (existing.earned / existing.possible) * 100 : null;
    categories.set(name, existing);
  }
  return [...categories.values()].sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0) || a.name.localeCompare(b.name));
};

export const gradedPointTotals = (assignments: NormalizedAssignment[]) =>
  gradedAssignments(assignments).reduce(
    (total, assignment) => ({
      earned: total.earned + assignment.submission!.score!,
      possible: total.possible + assignment.pointsPossible!,
    }),
    { earned: 0, possible: 0 },
  );

export const ungradedPossiblePoints = (assignments: NormalizedAssignment[]): number =>
  assignments.reduce((total, assignment) => {
    if (assignment.submission?.excused || assignment.submission?.score !== null && assignment.submission?.score !== undefined) return total;
    return total + (assignment.pointsPossible ?? 0);
  }, 0);

export const requiredFinalPoints = (
  earned: number,
  gradedPossible: number,
  remainingPossible: number,
  targetPercent: number,
): { points: number; percent: number | null } => {
  const points = (targetPercent / 100) * (gradedPossible + remainingPossible) - earned;
  return {
    points,
    percent: remainingPossible > 0 ? (points / remainingPossible) * 100 : null,
  };
};
