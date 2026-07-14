import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText, Card, TextField } from "@/components/ui";
import { colors, palette, spacing } from "@/constants/theme";
import type { NormalizedAssignment } from "@/types/domain";
import { gradedPointTotals, requiredFinalPoints, ungradedPossiblePoints } from "@/utils/grades";

const number = (value: number): string => Number(value.toFixed(1)).toString();

export function FinalGradeCalculator({ assignments }: { assignments: NormalizedAssignment[] }) {
  const totals = useMemo(() => gradedPointTotals(assignments), [assignments]);
  const defaultRemaining = useMemo(() => ungradedPossiblePoints(assignments), [assignments]);
  const [target, setTarget] = useState("90");
  const [remaining, setRemaining] = useState(String(defaultRemaining || 100));
  useEffect(() => {
    if (defaultRemaining > 0) setRemaining(String(defaultRemaining));
  }, [defaultRemaining]);
  const targetValue = Number(target);
  const remainingValue = Number(remaining);
  const result = requiredFinalPoints(
    totals.earned,
    totals.possible,
    Number.isFinite(remainingValue) ? Math.max(0, remainingValue) : 0,
    Number.isFinite(targetValue) ? targetValue : 0,
  );

  let resultText = "Enter a target and remaining points.";
  if (Number.isFinite(targetValue) && Number.isFinite(remainingValue) && remainingValue >= 0) {
    if (result.points <= 0) resultText = `You already have enough points for an estimated ${number(targetValue)}%.`;
    else if (result.percent !== null && result.percent > 100) resultText = `You would need ${number(result.points)}/${number(remainingValue)} points (${number(result.percent)}%), which is above 100%.`;
    else if (result.percent !== null) resultText = `Aim for ${number(result.points)}/${number(remainingValue)} remaining points (${number(result.percent)}%).`;
  }

  return (
    <Card style={styles.card}>
      <View style={styles.fields}>
        <TextField label="Target grade (%)" value={target} onChangeText={setTarget} keyboardType="decimal-pad" />
        <TextField label="Remaining points" value={remaining} onChangeText={setRemaining} keyboardType="decimal-pad" />
      </View>
      <AppText variant="heading" color={palette.accent}>{resultText}</AppText>
      <AppText variant="caption">Estimate uses graded Canvas points plus the remaining points above. Weighted categories, dropped scores, and extra credit can change the official result.</AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  fields: { gap: spacing.md },
});
