import { StyleSheet, View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";

import { AppText, Card } from "@/components/ui";
import { colors, palette, spacing } from "@/constants/theme";
import type { NormalizedAssignment } from "@/types/domain";
import { assignmentCategorySummaries } from "@/utils/grades";

const number = (value: number): string => Number(value.toFixed(2)).toString();

export function GradeCategories({ assignments }: { assignments: NormalizedAssignment[] }) {
  const categories = assignmentCategorySummaries(assignments);
  if (!categories.length) return <AppText variant="caption">Canvas has not returned graded category data yet.</AppText>;
  return (
    <Card style={styles.card}>
      <View style={styles.grid}>
        {categories.map((category, index) => {
          const percent = category.percent ?? 0;
          const progress = Math.max(0, Math.min(1, percent / 100));
          const size = 96;
          const strokeWidth = 10;
          const radius = (size - strokeWidth) / 2;
          const circumference = 2 * Math.PI * radius;
          const ringColor = ringColors[index % ringColors.length]!;
          return (
            <View
              key={category.name}
              style={styles.category}
              accessibilityLabel={`${category.name}, ${number(percent)} percent, ${number(category.earned)} of ${number(category.possible)} points`}
            >
              <View style={styles.ring}>
                <Svg width={size} height={size}>
                  <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
                    <Circle
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke={colors.border}
                      strokeWidth={strokeWidth}
                    />
                    <Circle
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke={ringColor}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      strokeDasharray={[progress * circumference, circumference]}
                    />
                  </G>
                </Svg>
                <View style={styles.ringValue}>
                  <AppText variant="heading">{category.percent === null ? "—" : `${number(category.percent)}%`}</AppText>
                </View>
              </View>
              <AppText variant="label" numberOfLines={2} style={styles.categoryName}>{category.name}</AppText>
              <AppText variant="caption" style={styles.detail}>
                {number(category.earned)}/{number(category.possible)} pts · {category.assignmentCount} graded
              </AppText>
              {category.weight !== null ? <AppText variant="caption">{number(category.weight)}% weight</AppText> : null}
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const ringColors = [palette.accent, "#6978EE", "#4052C7", "#8791F3"] as const;

const styles = StyleSheet.create({
  card: { paddingVertical: spacing.lg },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xl },
  category: { flexGrow: 1, flexBasis: "42%", minWidth: 132, alignItems: "center", gap: spacing.xs },
  ring: { width: 96, height: 96, alignItems: "center", justifyContent: "center", marginBottom: spacing.xs },
  ringValue: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
  categoryName: { textAlign: "center", minHeight: 36 },
  detail: { color: colors.secondaryText, textAlign: "center" },
});
