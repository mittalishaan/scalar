import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { AppIcon, AppText } from "@/components/ui";
import { colors, palette, spacing } from "@/constants/theme";
import type { NormalizedAssignment } from "@/types/domain";
import type { AssignmentPresentation } from "@/types/intelligence";
import { formatAssignmentPercentage, formatAssignmentPoints, formatDateTime, formatRelativeUpdate } from "@/utils/format";
import { assignmentKindIcon, resolveAssignmentKind } from "@/lib/intelligence/classifier";

export const submissionLabel = (assignment: NormalizedAssignment): string => {
  const submission = assignment.submission;
  if (submission?.excused) return "Excused";
  if (submission?.missing) return "Missing";
  if (submission?.late) return "Late";
  if (submission?.workflowState === "graded") return "Graded";
  if (submission?.workflowState === "submitted") return "Submitted";
  return "Not submitted";
};

export function AssignmentRow({ assignment, presentation }: { assignment: NormalizedAssignment; presentation?: AssignmentPresentation | undefined }) {
  const state = submissionLabel(assignment);
  const displayName = assignment.name;
  const kind = resolveAssignmentKind(assignment.name, presentation?.kind);
  const percentage = formatAssignmentPercentage(
    assignment.submission?.score,
    assignment.pointsPossible,
    assignment.submission?.excused,
  );
  const gradeUpdatedAt = state === "Graded" ? assignment.submission?.gradedAt : null;
  const statusAppearance = state === "Missing"
    ? { foreground: palette.danger, surface: colors.dangerSurface }
    : state === "Late"
      ? { foreground: palette.yellow, surface: colors.yellowSurface }
      : state === "Graded"
        ? { foreground: palette.success, surface: colors.successSurface }
        : state === "Submitted"
          ? { foreground: palette.accent, surface: colors.accentSurface }
          : { foreground: palette.muted, surface: colors.mutedSurface };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${displayName}, ${state}`}
      onPress={() =>
        router.push({
          pathname: "/assignment/[assignmentId]",
          params: {
            assignmentId: assignment.id,
            institutionId: assignment.institutionId,
            courseId: assignment.canvasCourseId,
          },
        })
      }
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.65 }]}
    >
      <View style={[styles.kindIcon, { backgroundColor: statusAppearance.surface }]}>
        <AppIcon
          name={assignmentKindIcon[kind]}
          size={kind === "homework" ? 21 : 18}
          color={statusAppearance.foreground}
          weight={kind === "homework" ? "bold" : "semibold"}
        />
      </View>
      <View style={styles.copy}>
        <View style={styles.titleRow}>
          <AppText variant="label" numberOfLines={2} style={styles.title}>{displayName}</AppText>
          {percentage ? <AppText variant="heading" style={{ color: statusAppearance.foreground }}>{percentage}</AppText> : null}
        </View>
        <AppText variant="caption" numberOfLines={1}>{formatDateTime(assignment.dueAt)}</AppText>
        <View style={styles.metadataRow}>
          <AppText variant="caption" numberOfLines={1} style={styles.points}>
            {formatAssignmentPoints(assignment.submission?.score, assignment.pointsPossible, assignment.submission?.excused)}
          </AppText>
          <View style={styles.statusMeta}>
            <View style={styles.statusLabels}>
              <AppText variant="caption" numberOfLines={1} style={{ color: statusAppearance.foreground }}>{state}</AppText>
              {gradeUpdatedAt ? (
                <AppText variant="caption" numberOfLines={1} style={styles.updatedAt}>
                  {formatRelativeUpdate(gradeUpdatedAt)}
                </AppText>
              ) : null}
            </View>
            <AppIcon name="chevron.right" size={15} color={String(colors.secondaryText)} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 76, flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md },
  kindIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.accentSurface, alignItems: "center", justifyContent: "center" },
  copy: { flex: 1, gap: 2 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  title: { flex: 1 },
  points: { color: colors.text, fontWeight: "600" },
  metadataRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  statusMeta: { flexDirection: "row", alignItems: "center", gap: spacing.xs, flexShrink: 0 },
  statusLabels: { alignItems: "flex-end", gap: 1 },
  updatedAt: { fontSize: 11, lineHeight: 14 },
});
