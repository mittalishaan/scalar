import type { NormalizedAssignment, NormalizedCourse } from "@/types/domain";
import type {
  AcademicMetadata,
  AssignmentKind,
  CourseSubject,
} from "@/types/intelligence";

export const assignmentKindIcon: Record<AssignmentKind, string> = {
  test: "doc.text.fill",
  quiz: "checkmark.circle.fill",
  homework: "pencil",
  project: "hammer.fill",
  lab: "flask.fill",
  discussion: "bubble.left.and.bubble.right.fill",
  reading: "book.fill",
  paper: "pencil.and.scribble",
  presentation: "person.2.fill",
  other: "tray.full.fill",
};

export const courseSubjectIcon: Record<CourseSubject, string> = {
  math: "function",
  physics: "atom",
  chemistry: "flask.fill",
  biology: "leaf.fill",
  "computer-science": "chevron.left.forwardslash.chevron.right",
  humanities: "book.closed.fill",
  language: "textformat",
  "social-science": "person.3.fill",
  business: "chart.line.uptrend.xyaxis",
  art: "paintbrush.fill",
  other: "graduationcap.fill",
};

export const cleanAssignmentName = (name: string): string => name.trim();

/**
 * AI classification output may never change the displayed assignment name.
 * Canvas remains the source of truth for every character of the title.
 */
export const conservativeAssignmentName = (original: string, _proposed: string): string =>
  cleanAssignmentName(original);

export const inferAssignmentKind = (name: string): AssignmentKind => {
  const value = name.toLowerCase();
  if (/\b(midterm|final|exam|test)\b/.test(value)) return "test";
  // Canvas titles are not always human-formatted and can contain instructor
  // typos. The sequence "quiz" anywhere in the title is an explicit signal
  // (for example, "quizmagnetismD" or "pquiz").
  if (value.includes("quiz")) return "quiz";
  if (/\b(lab|experiment)\b/.test(value)) return "lab";
  if (/\b(project|capstone)\b/.test(value)) return "project";
  if (/\b(discussion|forum|reply|post)\b/.test(value)) return "discussion";
  if (/\b(read|reading|chapter)\b/.test(value)) return "reading";
  if (/\b(essay|paper|reflection|report)\b/.test(value)) return "paper";
  if (/\b(presentation|speech|slides)\b/.test(value)) return "presentation";
  if (/\b(homework|problem set|worksheet|practice|exercise|module|content questions?)\b/.test(value)) return "homework";
  return "other";
};

/**
 * Explicit words in the Canvas title are more reliable than a remote guess.
 * AI remains useful only when the title itself has no recognizable signal.
 */
export const resolveAssignmentKind = (name: string, suggested?: AssignmentKind): AssignmentKind => {
  const inferred = inferAssignmentKind(name);
  return inferred === "other" ? suggested ?? "other" : inferred;
};

export const inferCourseSubject = (name: string, code: string): CourseSubject => {
  const value = `${name} ${code}`.toLowerCase();
  if (/\b(math|calculus|algebra|geometry|statistics|stat)\b/.test(value)) return "math";
  if (/\b(physics|phys)\b/.test(value)) return "physics";
  if (/\b(chemistry|chem)\b/.test(value)) return "chemistry";
  if (/\b(biology|bio|anatomy|physiology|ecology)\b/.test(value)) return "biology";
  if (/\b(computer|programming|data structures|software|coding|cis|csci|cs)\b/.test(value)) return "computer-science";
  if (/\b(english|history|philosophy|literature|humanities|engl|hist)\b/.test(value)) return "humanities";
  if (/\b(spanish|french|japanese|language|linguistics)\b/.test(value)) return "language";
  if (/\b(psychology|sociology|political|anthropology|economics|psych|soci)\b/.test(value)) return "social-science";
  if (/\b(business|accounting|finance|marketing|management)\b/.test(value)) return "business";
  if (/\b(art|design|music|theater|photography)\b/.test(value)) return "art";
  return "other";
};

export const fallbackAcademicMetadata = (
  assignments: NormalizedAssignment[],
  courses: NormalizedCourse[],
): AcademicMetadata => ({
  assignments: assignments.map((assignment) => ({
    id: assignment.id,
    cleanName: cleanAssignmentName(assignment.name),
    kind: inferAssignmentKind(assignment.name),
  })),
  courses: courses.map((course) => ({
    id: course.id,
    subject: inferCourseSubject(course.name, course.code),
  })),
  source: "local-fallback",
});
