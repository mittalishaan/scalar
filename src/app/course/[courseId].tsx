import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActionSheetIOS, Alert, Platform, Pressable, StyleSheet, View } from "react-native";

import { AssignmentRow } from "@/components/assignment-row";
import { GradeChart } from "@/components/grade-chart";
import { InstitutionBadge } from "@/components/institution-badge";
import { AppIcon, AppText, Card, EmptyState, Screen, SectionHeader, StatusBanner } from "@/components/ui";
import { colors, palette, spacing } from "@/constants/theme";
import { useCourseAssignments, useCourses, useGradeSnapshots } from "@/hooks/use-canvas-data";
import { useAcademicMetadata } from "@/hooks/use-academic-metadata";
import { gradedAssignmentsNewestFirst, remainingAssignmentsUpcomingFirst } from "@/utils/course-assignments";
import { uniqueById } from "@/utils/collections";
import { formatGrade, formatRelativeUpdate, wasUpdatedWithin } from "@/utils/format";
import { displayedLetterGrade, latestAssignmentGradeUpdatedAt, latestIsoTimestamp } from "@/utils/grades";

export default function CourseDetailsScreen() {
  const [chartScrubbing, setChartScrubbing] = useState(false);
  const [assignmentTab, setAssignmentTab] = useState<"graded" | "assignments">("graded");
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const courses = useCourses();
  const course = courses.data?.items.find((item) => item.id === courseId);
  const assignments = useCourseAssignments(course?.institutionId ?? "", course?.canvasId ?? "", course?.name);
  const snapshots = useGradeSnapshots(
    course?.institutionId ?? "",
    course?.canvasId ?? "",
    course?.lastSyncedAt ?? "",
  );
  const metadata = useAcademicMetadata(assignments.data?.items ?? [], course ? [course] : []);
  if (courses.isPending || !course) {
    return <Screen><EmptyState icon="arrow.clockwise" title="Loading course" message="Scalar is retrieving the latest course details." /></Screen>;
  }
  const allAssignments = uniqueById(assignments.data?.items ?? []);
  const latestGradeUpdatedAt = latestIsoTimestamp([
    course.latestGradeUpdatedAt,
    latestAssignmentGradeUpdatedAt(allAssignments),
  ]);
  const recentlyUpdated = wasUpdatedWithin(latestGradeUpdatedAt);
  const gradedAssignments = gradedAssignmentsNewestFirst(allAssignments);
  const remainingAssignments = remainingAssignmentsUpcomingFirst(allAssignments);
  const visibleAssignments = assignmentTab === "graded" ? gradedAssignments : remainingAssignments;
  const scoreText = course.grade.currentScore === null
    ? null
    : Number(course.grade.currentScore.toFixed(1)).toString();
  const letterGrade = displayedLetterGrade(course.grade.currentGrade, course.grade.currentScore);
  const gradeValue = letterGrade && scoreText
    ? `${letterGrade} (${scoreText}%)`
    : scoreText ? `${scoreText}%` : "—";
  const openCalculator = () => router.push({
    pathname: "/calculator/[courseId]",
    params: { courseId: course.id },
  });
  const showCourseOptions = () => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ["Final grade calculator", "Cancel"],
          cancelButtonIndex: 1,
          title: course.name,
        },
        (buttonIndex) => {
          if (buttonIndex === 0) openCalculator();
        },
      );
      return;
    }
    Alert.alert(course.name, undefined, [
      { text: "Final grade calculator", onPress: openCalculator },
      { text: "Cancel", style: "cancel" },
    ]);
  };
  return (
    <Screen scrollEnabled={!chartScrubbing}>
      <InstitutionBadge name={course.institutionName} />
      <View style={styles.heading}><AppText variant="title">{course.name}</AppText><AppText style={styles.subtitle}>{course.code}{course.instructorName ? ` · ${course.instructorName}` : ""}</AppText></View>
      <Card style={styles.gradeCard}>
        <View style={styles.gradeRow}>
          <AppText variant="label" style={styles.gradeLabel}>Course Grade</AppText>
          <View style={styles.gradeActions}>
            <AppText variant="title" color={palette.accent} style={styles.gradeValue}>
              {course.grade.isHidden ? "Hidden" : gradeValue}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Course options"
              hitSlop={10}
              onPress={showCourseOptions}
              style={({ pressed }) => pressed && styles.pressed}
            >
              <AppIcon name="ellipsis.circle" size={27} color={palette.accent} weight="semibold" />
            </Pressable>
          </View>
        </View>
        {course.pointsEarned !== null && course.pointsPossible !== null ? <AppText variant="caption">{course.pointsEarned} of {course.pointsPossible} points</AppText> : null}
        {latestGradeUpdatedAt ? (
          <View style={styles.updateRow}>
            {recentlyUpdated ? (
              <View style={styles.recentBadge}>
                <AppText variant="caption" color={palette.success}>Recently updated</AppText>
              </View>
            ) : null}
            <AppText variant="caption">{formatRelativeUpdate(latestGradeUpdatedAt)}</AppText>
          </View>
        ) : null}
      </Card>
      <StatusBanner status={assignments.data?.status ?? "up-to-date"} />
      <SectionHeader title="Grade history" />
      <Card>
        <GradeChart
          assignments={assignments.data?.items ?? []}
          currentScore={course.grade.currentScore}
          snapshots={snapshots.data ?? []}
          onScrubbingChange={setChartScrubbing}
        />
      </Card>
      <SectionHeader title="Coursework" />
      <View style={styles.assignmentTabs} accessibilityRole="tablist">
        {([
          ["graded", `Graded (${gradedAssignments.length})`],
          ["assignments", `Assigned (${remainingAssignments.length})`],
        ] as const).map(([value, label]) => {
          const selected = assignmentTab === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setAssignmentTab(value)}
              style={({ pressed }) => [styles.assignmentTab, selected && styles.assignmentTabSelected, pressed && styles.pressed]}
            >
              <AppText variant="label" style={selected ? styles.assignmentTabTextSelected : undefined}>{label}</AppText>
            </Pressable>
          );
        })}
      </View>
      {assignments.isPending ? (
        <EmptyState icon="arrow.clockwise" title="Loading assignments" message="Scalar is synchronizing this course." />
      ) : visibleAssignments.length ? (
        <Card>{visibleAssignments.map((assignment) => <AssignmentRow key={assignment.id} assignment={assignment} presentation={metadata.assignmentById.get(assignment.id)} />)}</Card>
      ) : (
        <EmptyState
          icon={assignmentTab === "graded" ? "checkmark.circle.fill" : "checklist"}
          title={assignmentTab === "graded" ? "No graded work" : "No remaining assignments"}
          message={assignmentTab === "graded"
            ? "Canvas has not returned any graded assignments for this course."
            : "There are no ungraded assignments to show."}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: spacing.xs }, subtitle: { color: colors.secondaryText },
  gradeCard: { gap: spacing.md },
  gradeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.lg },
  gradeValue: { flexShrink: 1, textAlign: "right" },
  gradeLabel: { flex: 1, textAlign: "left" },
  gradeActions: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  updateRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" },
  recentBadge: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: 999, backgroundColor: colors.successSurface },
  assignmentTabs: { flexDirection: "row", padding: 3, borderRadius: 12, backgroundColor: colors.mutedSurface },
  assignmentTab: { flex: 1, minHeight: 38, borderRadius: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.sm },
  assignmentTabSelected: { backgroundColor: colors.surface },
  assignmentTabTextSelected: { color: palette.accent },
  pressed: { opacity: 0.55 },
});
