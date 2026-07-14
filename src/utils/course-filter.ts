import type { NormalizedCourse } from "@/types/domain";

const nonAcademicShell = /\b(?:orientation|student resources?|student services?|resource centers?|health services?|financial aid|basic needs|career centers?|counseling|tutoring|online learning|library resources?|homeroom|sandbox|training|demo course|test course|practice course|announcements?)\b/i;

export const isMeaningfulCourse = (course: NormalizedCourse): boolean => {
  const label = `${course.name} ${course.code}`;
  if (nonAcademicShell.test(label) && course.grade.isHidden) return false;
  if (
    course.name === "Untitled course" &&
    course.code === "Course" &&
    !course.instructorName &&
    course.grade.isHidden
  ) return false;
  return true;
};
