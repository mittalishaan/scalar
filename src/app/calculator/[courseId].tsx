import { useLocalSearchParams } from "expo-router";

import { FinalGradeCalculator } from "@/components/final-grade-calculator";
import { AppText, EmptyState, Screen } from "@/components/ui";
import { useCourseAssignments, useCourses } from "@/hooks/use-canvas-data";

export default function FinalGradeCalculatorScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const courses = useCourses();
  const course = courses.data?.items.find((item) => item.id === courseId);
  const assignments = useCourseAssignments(course?.institutionId ?? "", course?.canvasId ?? "", course?.name);

  if (courses.isPending || !course) {
    return <Screen><EmptyState icon="arrow.clockwise" title="Loading calculator" message="Scalar is retrieving the course grade data." /></Screen>;
  }

  return (
    <Screen>
      <AppText variant="title">{course.name}</AppText>
      <AppText variant="caption">Estimate the score needed on your remaining coursework.</AppText>
      <FinalGradeCalculator assignments={assignments.data?.items ?? []} />
    </Screen>
  );
}
