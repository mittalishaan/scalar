export type CanvasDataMode = "mock" | "personal-access-token" | "oauth";

export type CanvasObjectType =
  | "user"
  | "course"
  | "assignment"
  | "submission"
  | "calendar-item";

export type GlobalCanvasId = `${string}:${CanvasObjectType}:${string}`;

export interface Institution {
  id: string;
  name: string;
  canvasBaseUrl: string;
  isSupported: boolean;
}

export interface CanvasConnection {
  institutionId: string;
  institutionName: string;
  canvasBaseUrl: string;
  tokenStorageKey: string;
  canvasUserId?: string;
  canvasUserName?: string;
  connectedAt?: string;
  lastSuccessfulSync?: string;
  status?: SyncStatus;
}

export interface CanvasUser {
  id: GlobalCanvasId;
  canvasId: string;
  institutionId: string;
  name: string;
  shortName: string;
  avatarUrl: string | null;
}

export interface EnrollmentGrade {
  currentScore: number | null;
  currentGrade: string | null;
  finalScore: number | null;
  finalGrade: string | null;
  isHidden: boolean;
}

export type CourseWorkflowState = "current" | "future" | "concluded";

export interface NormalizedCourse {
  id: GlobalCanvasId;
  canvasId: string;
  institutionId: string;
  institutionName: string;
  name: string;
  code: string;
  instructorName: string | null;
  startAt: string | null;
  endAt: string | null;
  workflowState: CourseWorkflowState;
  grade: EnrollmentGrade;
  pointsEarned: number | null;
  pointsPossible: number | null;
  nextAssignment: Pick<NormalizedAssignment, "id" | "name" | "dueAt"> | null;
  latestGradeUpdatedAt: string | null;
  lastSyncedAt: string;
}

export interface RecentGradeUpdate {
  institutionId: string;
  canvasCourseId: string;
  canvasAssignmentId: string;
  gradedAt: string;
}

export type SubmissionWorkflowState =
  | "unsubmitted"
  | "submitted"
  | "graded"
  | "pending-review";

export interface NormalizedSubmission {
  id: GlobalCanvasId;
  canvasId: string;
  assignmentId: GlobalCanvasId;
  courseId: GlobalCanvasId;
  score: number | null;
  grade: string | null;
  workflowState: SubmissionWorkflowState;
  submittedAt: string | null;
  gradedAt: string | null;
  missing: boolean;
  late: boolean;
  excused: boolean;
  comments: SubmissionComment[];
}

export interface SubmissionComment {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface NormalizedAssignment {
  id: GlobalCanvasId;
  canvasId: string;
  courseId: GlobalCanvasId;
  canvasCourseId: string;
  institutionId: string;
  institutionName: string;
  courseName: string;
  name: string;
  description: string;
  assignmentGroup: string | null;
  assignmentGroupWeight?: number | null;
  dueAt: string | null;
  pointsPossible: number | null;
  htmlUrl: string;
  submission: NormalizedSubmission | null;
}

export interface CalendarItem {
  id: GlobalCanvasId;
  institutionId: string;
  courseId: GlobalCanvasId;
  title: string;
  startAt: string;
  endAt: string | null;
  assignmentId: GlobalCanvasId | null;
}

export interface GradeSnapshot {
  id: string;
  appUserId: string;
  institutionId: string;
  canvasCourseId: string;
  score: number | null;
  letterGrade: string | null;
  recordedAt: string;
  source: "canvas-sync";
}

export type SyncStatus =
  | "up-to-date"
  | "refreshing"
  | "offline"
  | "partial"
  | "connection-expired";

export interface CanvasProvider {
  validateConnection(connection: CanvasConnection, signal?: AbortSignal): Promise<CanvasUser>;
  getCourses(connection: CanvasConnection, signal?: AbortSignal): Promise<NormalizedCourse[]>;
  getRecentGradeUpdates(
    connection: CanvasConnection,
    signal?: AbortSignal,
  ): Promise<RecentGradeUpdate[]>;
  getCourseAssignments(
    connection: CanvasConnection,
    courseId: string,
    signal?: AbortSignal,
  ): Promise<NormalizedAssignment[]>;
  getUpcomingAssignments(
    connection: CanvasConnection,
    startDate: Date,
    endDate: Date,
    signal?: AbortSignal,
  ): Promise<NormalizedAssignment[]>;
  getNextAssignment(
    connection: CanvasConnection,
    courseId: string,
    courseName: string,
    signal?: AbortSignal,
  ): Promise<NormalizedAssignment | null>;
  getStudentSubmissions(
    connection: CanvasConnection,
    courseId: string,
    signal?: AbortSignal,
  ): Promise<NormalizedSubmission[]>;
}
