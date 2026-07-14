import type {
  RawAssignment,
  RawCanvasUser,
  RawCourse,
  RawSubmission,
} from "@/lib/canvas/raw-types";
import type {
  CanvasConnection,
  CanvasUser,
  CourseWorkflowState,
  NormalizedAssignment,
  NormalizedCourse,
  NormalizedSubmission,
  SubmissionWorkflowState,
} from "@/types/domain";
import { stripCanvasHtml } from "@/utils/format";
import { globalCanvasId } from "@/utils/ids";

export const normalizeUser = (raw: RawCanvasUser, connection: CanvasConnection): CanvasUser => ({
  id: globalCanvasId(connection.institutionId, "user", raw.id),
  canvasId: String(raw.id),
  institutionId: connection.institutionId,
  name: raw.name,
  shortName: raw.short_name ?? raw.name,
  avatarUrl: raw.avatar_url ?? null,
});

const courseState = (raw: RawCourse): CourseWorkflowState => {
  const now = Date.now();
  if (raw.concluded || raw.workflow_state === "completed" || (raw.end_at && new Date(raw.end_at).getTime() < now)) {
    return "concluded";
  }
  if (raw.start_at && new Date(raw.start_at).getTime() > now) return "future";
  return "current";
};

export const normalizeCourse = (
  raw: RawCourse,
  connection: CanvasConnection,
): NormalizedCourse => {
  const enrollment = raw.enrollments?.find((item) =>
    item.type ? item.type.toLowerCase().includes("student") : true,
  );
  const grades = enrollment?.grades;
  const currentScore =
    grades?.current_score ?? enrollment?.computed_current_score ?? enrollment?.current_score ?? null;
  const currentGrade =
    grades?.current_grade ?? enrollment?.computed_current_grade ?? enrollment?.current_grade ?? null;
  const finalScore =
    grades?.final_score ?? enrollment?.computed_final_score ?? enrollment?.final_score ?? null;
  const finalGrade =
    grades?.final_grade ?? enrollment?.computed_final_grade ?? enrollment?.final_grade ?? null;
  const hasGradeFields =
    grades !== undefined ||
    enrollment?.computed_current_score !== undefined ||
    enrollment?.computed_current_grade !== undefined ||
    enrollment?.current_score !== undefined ||
    enrollment?.current_grade !== undefined;
  return {
    id: globalCanvasId(connection.institutionId, "course", raw.id),
    canvasId: String(raw.id),
    institutionId: connection.institutionId,
    institutionName: connection.institutionName,
    name: raw.name ?? "Untitled course",
    code: raw.course_code ?? "Course",
    instructorName: raw.teachers?.[0]?.display_name ?? null,
    startAt: raw.start_at ?? null,
    endAt: raw.end_at ?? null,
    workflowState: courseState(raw),
    grade: {
      currentScore,
      currentGrade,
      finalScore,
      finalGrade,
      isHidden: !hasGradeFields || (currentScore === null && currentGrade === null),
    },
    pointsEarned: null,
    pointsPossible: null,
    nextAssignment: null,
    latestGradeUpdatedAt: null,
    lastSyncedAt: new Date().toISOString(),
  };
};

const submissionState = (value: string | undefined): SubmissionWorkflowState => {
  if (value === "graded") return "graded";
  if (value === "submitted") return "submitted";
  if (value === "pending_review") return "pending-review";
  return "unsubmitted";
};

export const normalizeSubmission = (
  raw: RawSubmission,
  connection: CanvasConnection,
): NormalizedSubmission => ({
  id: globalCanvasId(connection.institutionId, "submission", raw.id),
  canvasId: String(raw.id),
  assignmentId: globalCanvasId(connection.institutionId, "assignment", raw.assignment_id),
  courseId: globalCanvasId(connection.institutionId, "course", raw.course_id),
  score: raw.score ?? null,
  grade: raw.grade ?? null,
  workflowState: submissionState(raw.workflow_state),
  submittedAt: raw.submitted_at ?? null,
  gradedAt: raw.graded_at ?? null,
  missing: raw.missing ?? false,
  late: raw.late ?? false,
  excused: raw.excused ?? false,
  comments: (raw.submission_comments ?? []).map((comment) => ({
    id: String(comment.id),
    authorName: comment.author_name ?? "Instructor",
    body: stripCanvasHtml(comment.comment),
    createdAt: comment.created_at ?? new Date(0).toISOString(),
  })),
});

export const normalizeAssignment = (
  raw: RawAssignment,
  connection: CanvasConnection,
  courseName = "Canvas course",
  assignmentGroupWeight: number | null = null,
): NormalizedAssignment => ({
  id: globalCanvasId(connection.institutionId, "assignment", raw.id),
  canvasId: String(raw.id),
  courseId: globalCanvasId(connection.institutionId, "course", raw.course_id),
  canvasCourseId: String(raw.course_id),
  institutionId: connection.institutionId,
  institutionName: connection.institutionName,
  courseName,
  name: raw.name ?? raw.title ?? "Untitled assignment",
  description: stripCanvasHtml(raw.description),
  assignmentGroup: raw.assignment_group?.name ?? null,
  assignmentGroupWeight,
  dueAt: raw.due_at ?? null,
  pointsPossible: raw.points_possible ?? null,
  htmlUrl: raw.html_url ?? `${connection.canvasBaseUrl}/courses/${raw.course_id}/assignments/${raw.id}`,
  submission: raw.submission ? normalizeSubmission(raw.submission, connection) : null,
});
