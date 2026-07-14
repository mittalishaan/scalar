import { router } from "expo-router";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import { InstitutionBadge } from "@/components/institution-badge";
import { AppIcon, AppText, Card } from "@/components/ui";
import { colors, palette, spacing } from "@/constants/theme";
import type { NormalizedCourse } from "@/types/domain";
import type { CoursePresentation } from "@/types/intelligence";
import { formatDateTime, formatGrade, formatRelativeSync, formatRelativeUpdate, wasUpdatedWithin } from "@/utils/format";
import { displayedLetterGrade } from "@/utils/grades";
import { courseSubjectIcon } from "@/lib/intelligence/classifier";

export function CourseCard({ course, presentation }: { course: NormalizedCourse; presentation?: CoursePresentation | undefined }) {
  const letterGrade = displayedLetterGrade(course.grade.currentGrade, course.grade.currentScore);
  const recentlyUpdated = wasUpdatedWithin(course.latestGradeUpdatedAt);
  const gradeText = course.grade.isHidden
    ? "Grade hidden by instructor"
    : `${letterGrade ? `${letterGrade}, ` : ""}${formatGrade(course.grade.currentScore)}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${course.name}, ${gradeText}`}
      onPress={() => router.push({ pathname: "/course/[courseId]", params: { courseId: course.id } })}
      style={({ pressed }) => pressed && { opacity: 0.72 }}
    >
      <Card style={styles.card}>
        <View style={styles.topRow}>
          <InstitutionBadge name={course.institutionName} />
          <View style={styles.topActions}>
            {recentlyUpdated ? (
              <View style={styles.recentBadge}>
                <AppText variant="caption" color={palette.success}>Recently updated</AppText>
              </View>
            ) : null}
            <AppIcon name="chevron.right" color={String(colors.secondaryText)} />
          </View>
        </View>
        <View style={styles.titleRow}>
          <View style={styles.subjectIcon}>
            <AppIcon name={courseSubjectIcon[presentation?.subject ?? "other"]} size={18} />
          </View>
          <View style={styles.courseCopy}>
            <AppText variant="heading">{course.name}</AppText>
            <AppText variant="caption">
              {course.code}{course.instructorName ? ` · ${course.instructorName}` : ""}
            </AppText>
          </View>
          {!course.grade.isHidden ? (
            <View style={styles.grade} accessibilityLabel={`${letterGrade ?? "Course grade"}, ${formatGrade(course.grade.currentScore)}`}>
              <AppText
                variant={letterGrade ? "hero" : "title"}
                color={palette.accent}
                numberOfLines={1}
                adjustsFontSizeToFit
                style={styles.gradeLetter}
              >
                {letterGrade ?? formatGrade(course.grade.currentScore)}
              </AppText>
              {letterGrade ? (
                <AppText variant="label" color={palette.accent}>{formatGrade(course.grade.currentScore)}</AppText>
              ) : null}
              {course.latestGradeUpdatedAt ? (
                <AppText variant="caption" numberOfLines={1} style={styles.gradeUpdatedAt}>
                  {formatRelativeUpdate(course.latestGradeUpdatedAt)}
                </AppText>
              ) : null}
            </View>
          ) : null}
        </View>
        {course.grade.isHidden ? (
          <View style={styles.hiddenGradeRow}>
            <AppText variant="label">Grade hidden by instructor</AppText>
            {course.latestGradeUpdatedAt ? (
              <AppText variant="caption">{formatRelativeUpdate(course.latestGradeUpdatedAt)}</AppText>
            ) : null}
          </View>
        ) : null}
        <View style={styles.divider} />
        <View style={styles.footer}>
          <View style={styles.courseCopy}>
            <AppText variant="caption">Next assignment</AppText>
            <AppText variant="label" numberOfLines={1}>{course.nextAssignment?.name ?? "No upcoming due dates"}</AppText>
          </View>
          <AppText variant="caption">
            {course.nextAssignment?.dueAt ? formatDateTime(course.nextAssignment.dueAt) : formatRelativeSync(course.lastSyncedAt)}
          </AppText>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  topActions: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  recentBadge: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: 999, backgroundColor: colors.successSurface },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  subjectIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.accentSurface, alignItems: "center", justifyContent: "center" },
  courseCopy: { flex: 1, gap: 3 },
  grade: {
    minWidth: Platform.OS === "android" ? 72 : 92,
    maxWidth: Platform.OS === "android" ? 96 : 120,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  gradeLetter: { fontWeight: "900", letterSpacing: -1.4 },
  gradeUpdatedAt: { marginTop: 2, textAlign: "right" },
  hiddenGradeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm, flexWrap: "wrap" },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  footer: { gap: spacing.sm },
});
