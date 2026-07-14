import type {
  CanvasConnection,
  CanvasUser,
  GradeSnapshot,
  NormalizedAssignment,
  NormalizedCourse,
  NormalizedSubmission,
} from "@/types/domain";
import { globalCanvasId } from "@/utils/ids";

const isoFromNow = (days: number, hour: number): string => {
  const value = new Date();
  value.setDate(value.getDate() + days);
  value.setHours(hour, 0, 0, 0);
  return value.toISOString();
};

export const mockConnections: CanvasConnection[] = [
  {
    institutionId: "west-valley",
    institutionName: "West Valley College",
    canvasBaseUrl: "https://wvm.instructure.com",
    tokenStorageKey: "mock-device-local-credential",
    canvasUserId: "42",
    canvasUserName: "Scalar Student",
    connectedAt: isoFromNow(-42, 10),
    lastSuccessfulSync: new Date().toISOString(),
    status: "up-to-date",
  },
  {
    institutionId: "foothill",
    institutionName: "Foothill College",
    canvasBaseUrl: "https://foothillcollege.instructure.com",
    tokenStorageKey: "mock-device-local-credential",
    canvasUserId: "84",
    canvasUserName: "Scalar Student",
    connectedAt: isoFromNow(-20, 10),
    lastSuccessfulSync: new Date().toISOString(),
    status: "up-to-date",
  },
];

export const mockUsers: Record<string, CanvasUser> = {
  "west-valley": {
    id: globalCanvasId("west-valley", "user", "42"),
    canvasId: "42",
    institutionId: "west-valley",
    name: "Scalar Student",
    shortName: "Scalar",
    avatarUrl: null,
  },
  foothill: {
    id: globalCanvasId("foothill", "user", "84"),
    canvasId: "84",
    institutionId: "foothill",
    name: "Scalar Student",
    shortName: "Scalar",
    avatarUrl: null,
  },
};

const submission = (
  institutionId: string,
  courseId: string,
  assignmentId: string,
  state: "unsubmitted" | "submitted" | "graded",
  score: number | null,
  flags: { missing?: boolean; late?: boolean; excused?: boolean } = {},
): NormalizedSubmission => ({
  id: globalCanvasId(institutionId, "submission", `s-${assignmentId}`),
  canvasId: `s-${assignmentId}`,
  assignmentId: globalCanvasId(institutionId, "assignment", assignmentId),
  courseId: globalCanvasId(institutionId, "course", courseId),
  score,
  grade: score === null ? null : String(score),
  workflowState: state,
  submittedAt: state === "unsubmitted" ? null : isoFromNow(-1, 19),
  gradedAt: state === "graded" ? isoFromNow(0, 9) : null,
  missing: flags.missing ?? false,
  late: flags.late ?? false,
  excused: flags.excused ?? false,
  comments:
    state === "graded"
      ? [
          {
            id: `comment-${assignmentId}`,
            authorName: "Dr. Rivera",
            body: "Strong reasoning and clear use of evidence.",
            createdAt: isoFromNow(0, 9),
          },
        ]
      : [],
});

export const mockAssignments: NormalizedAssignment[] = [
  {
    id: globalCanvasId("west-valley", "assignment", "301"),
    canvasId: "301",
    courseId: globalCanvasId("west-valley", "course", "101"),
    canvasCourseId: "101",
    institutionId: "west-valley",
    institutionName: "West Valley College",
    courseName: "Introduction to Psychology",
    name: "Memory and Cognition Reflection",
    description: "Connect one concept from this week’s reading to an observation from everyday life.",
    assignmentGroup: "Reflections",
    dueAt: isoFromNow(0, 23),
    pointsPossible: 20,
    htmlUrl: "https://wvm.instructure.com/courses/101/assignments/301",
    submission: submission("west-valley", "101", "301", "unsubmitted", null),
  },
  {
    id: globalCanvasId("west-valley", "assignment", "302"),
    canvasId: "302",
    courseId: globalCanvasId("west-valley", "course", "102"),
    canvasCourseId: "102",
    institutionId: "west-valley",
    institutionName: "West Valley College",
    courseName: "Data Structures",
    name: "Balanced Trees Lab",
    description: "Implement insert and lookup operations, then document the runtime of each operation.",
    assignmentGroup: "Labs",
    dueAt: isoFromNow(1, 17),
    pointsPossible: 50,
    htmlUrl: "https://wvm.instructure.com/courses/102/assignments/302",
    submission: submission("west-valley", "102", "302", "submitted", null),
  },
  {
    id: globalCanvasId("foothill", "assignment", "301"),
    canvasId: "301",
    courseId: globalCanvasId("foothill", "course", "201"),
    canvasCourseId: "201",
    institutionId: "foothill",
    institutionName: "Foothill College",
    courseName: "Environmental Science",
    name: "Watershed Field Notes",
    description: "Submit annotated observations and a short analysis of the watershed sample.",
    assignmentGroup: "Field work",
    dueAt: isoFromNow(3, 15),
    pointsPossible: 30,
    htmlUrl: "https://foothillcollege.instructure.com/courses/201/assignments/301",
    submission: submission("foothill", "201", "301", "unsubmitted", null),
  },
  {
    id: globalCanvasId("west-valley", "assignment", "299"),
    canvasId: "299",
    courseId: globalCanvasId("west-valley", "course", "101"),
    canvasCourseId: "101",
    institutionId: "west-valley",
    institutionName: "West Valley College",
    courseName: "Introduction to Psychology",
    name: "Research Methods Quiz",
    description: "Review validity, reliability, and common experimental designs.",
    assignmentGroup: "Quizzes",
    dueAt: isoFromNow(-2, 14),
    pointsPossible: 25,
    htmlUrl: "https://wvm.instructure.com/courses/101/assignments/299",
    submission: submission("west-valley", "101", "299", "graded", 23),
  },
  {
    id: globalCanvasId("foothill", "assignment", "304"),
    canvasId: "304",
    courseId: globalCanvasId("foothill", "course", "201"),
    canvasCourseId: "201",
    institutionId: "foothill",
    institutionName: "Foothill College",
    courseName: "Environmental Science",
    name: "Optional Community Observation",
    description: "Record a local ecological observation when convenient.",
    assignmentGroup: "Field work",
    dueAt: null,
    pointsPossible: 10,
    htmlUrl: "https://foothillcollege.instructure.com/courses/201/assignments/304",
    submission: submission("foothill", "201", "304", "unsubmitted", null),
  },
];

const nextAssignmentFor = (courseId: string) =>
  mockAssignments
    .filter((item) => item.canvasCourseId === courseId && item.dueAt && new Date(item.dueAt) > new Date())
    .sort((a, b) => new Date(a.dueAt ?? 0).getTime() - new Date(b.dueAt ?? 0).getTime())[0] ?? null;

const latestGradeUpdateFor = (courseId: string): string | null =>
  mockAssignments
    .filter((item) => item.canvasCourseId === courseId && item.submission?.gradedAt)
    .sort((a, b) => new Date(b.submission!.gradedAt!).getTime() - new Date(a.submission!.gradedAt!).getTime())[0]
    ?.submission?.gradedAt ?? null;

export const mockCourses: NormalizedCourse[] = [
  {
    id: globalCanvasId("west-valley", "course", "101"),
    canvasId: "101",
    institutionId: "west-valley",
    institutionName: "West Valley College",
    name: "Introduction to Psychology",
    code: "PSYC 001",
    instructorName: "Dr. Elena Rivera",
    startAt: isoFromNow(-50, 8),
    endAt: isoFromNow(45, 8),
    workflowState: "current",
    grade: { currentScore: 92.4, currentGrade: "A-", finalScore: null, finalGrade: null, isHidden: false },
    pointsEarned: 231,
    pointsPossible: 250,
    nextAssignment: nextAssignmentFor("101"),
    latestGradeUpdatedAt: latestGradeUpdateFor("101"),
    lastSyncedAt: new Date().toISOString(),
  },
  {
    id: globalCanvasId("west-valley", "course", "102"),
    canvasId: "102",
    institutionId: "west-valley",
    institutionName: "West Valley College",
    name: "Data Structures",
    code: "CIS 022C",
    instructorName: "Mina Patel",
    startAt: isoFromNow(-50, 8),
    endAt: isoFromNow(45, 8),
    workflowState: "current",
    grade: { currentScore: 88.7, currentGrade: "B+", finalScore: null, finalGrade: null, isHidden: false },
    pointsEarned: 399,
    pointsPossible: 450,
    nextAssignment: nextAssignmentFor("102"),
    latestGradeUpdatedAt: latestGradeUpdateFor("102"),
    lastSyncedAt: new Date().toISOString(),
  },
  {
    id: globalCanvasId("foothill", "course", "201"),
    canvasId: "201",
    institutionId: "foothill",
    institutionName: "Foothill College",
    name: "Environmental Science",
    code: "ENVS 010",
    instructorName: "Noah Chen",
    startAt: isoFromNow(-30, 8),
    endAt: isoFromNow(60, 8),
    workflowState: "current",
    grade: { currentScore: null, currentGrade: null, finalScore: null, finalGrade: null, isHidden: true },
    pointsEarned: null,
    pointsPossible: null,
    nextAssignment: nextAssignmentFor("201"),
    latestGradeUpdatedAt: latestGradeUpdateFor("201"),
    lastSyncedAt: new Date().toISOString(),
  },
  {
    id: globalCanvasId("foothill", "course", "202"),
    canvasId: "202",
    institutionId: "foothill",
    institutionName: "Foothill College",
    name: "Public Speaking",
    code: "COMM 001A",
    instructorName: "Avery Brooks",
    startAt: isoFromNow(28, 8),
    endAt: isoFromNow(110, 8),
    workflowState: "future",
    grade: { currentScore: null, currentGrade: null, finalScore: null, finalGrade: null, isHidden: true },
    pointsEarned: null,
    pointsPossible: null,
    nextAssignment: null,
    latestGradeUpdatedAt: latestGradeUpdateFor("202"),
    lastSyncedAt: new Date().toISOString(),
  },
  {
    id: globalCanvasId("west-valley", "course", "99"),
    canvasId: "99",
    institutionId: "west-valley",
    institutionName: "West Valley College",
    name: "College Composition",
    code: "ENGL 001A",
    instructorName: "Jordan Lee",
    startAt: isoFromNow(-150, 8),
    endAt: isoFromNow(-60, 8),
    workflowState: "concluded",
    grade: { currentScore: 94.1, currentGrade: "A", finalScore: 94.1, finalGrade: "A", isHidden: false },
    pointsEarned: 470.5,
    pointsPossible: 500,
    nextAssignment: null,
    latestGradeUpdatedAt: latestGradeUpdateFor("99"),
    lastSyncedAt: isoFromNow(-60, 18),
  },
];

export const mockSnapshots = (appUserId: string, courseId: string): GradeSnapshot[] => {
  const course = mockCourses.find((item) => item.canvasId === courseId);
  if (!course || course.grade.currentScore === null) return [];
  const scores = [course.grade.currentScore - 4.2, course.grade.currentScore - 1.8, course.grade.currentScore];
  return scores.map((score, index) => ({
    id: `scalar-snapshot-${courseId}-${index}`,
    appUserId,
    institutionId: course.institutionId,
    canvasCourseId: course.canvasId,
    score,
    letterGrade: index === scores.length - 1 ? course.grade.currentGrade : null,
    recordedAt: isoFromNow(-14 + index * 7, 12),
    source: "canvas-sync",
  }));
};
