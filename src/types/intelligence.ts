export const assignmentKinds = [
  "test",
  "quiz",
  "homework",
  "project",
  "lab",
  "discussion",
  "reading",
  "paper",
  "presentation",
  "other",
] as const;

export type AssignmentKind = (typeof assignmentKinds)[number];

export const courseSubjects = [
  "math",
  "physics",
  "chemistry",
  "biology",
  "computer-science",
  "humanities",
  "language",
  "social-science",
  "business",
  "art",
  "other",
] as const;

export type CourseSubject = (typeof courseSubjects)[number];

export interface AssignmentPresentation {
  id: string;
  cleanName: string;
  kind: AssignmentKind;
}

export interface CoursePresentation {
  id: string;
  subject: CourseSubject;
}

export interface AcademicMetadata {
  assignments: AssignmentPresentation[];
  courses: CoursePresentation[];
  source: "ai" | "local-fallback";
}
