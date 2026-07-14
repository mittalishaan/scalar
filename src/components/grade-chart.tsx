import { useCallback, useMemo, useState } from "react";
import { PanResponder, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { AppText } from "@/components/ui";
import { colors, palette, spacing } from "@/constants/theme";
import type { GradeSnapshot, NormalizedAssignment } from "@/types/domain";
import { formatGrade } from "@/utils/format";
import { formatGradeChartAxisLabel, gradeChartHeight, gradeChartInsets, gradeChartLayout, nearestGradeChartPointIndex, smoothGradeChartPath } from "@/utils/grade-chart";
import { estimatedGradeHistory } from "@/utils/grades";

const dateLabel = (value: string): string =>
  new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(value));

export function GradeChart({
  assignments,
  currentScore,
  snapshots,
  onScrubbingChange,
}: {
  assignments: NormalizedAssignment[];
  currentScore: number | null;
  snapshots: GradeSnapshot[];
  onScrubbingChange?: (scrubbing: boolean) => void;
}) {
  const [width, setWidth] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const estimated = estimatedGradeHistory(assignments, currentScore);
  const source = estimated.length > 1 ? estimated : snapshots;
  const scored = source
    .filter((snapshot): snapshot is GradeSnapshot & { score: number } =>
      snapshot.score !== null && Number.isFinite(snapshot.score),
    )
    .sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime());

  const layout = gradeChartLayout(
    scored.map((snapshot) => snapshot.score),
    width,
    scored.map((snapshot) => new Date(snapshot.recordedAt).getTime()),
  );
  const points = layout.points;
  const curve = smoothGradeChartPath(points);
  const selectAt = useCallback((locationX: number) => {
    const nextIndex = nearestGradeChartPointIndex(points, locationX);
    if (nextIndex !== null) setSelectedIndex(nextIndex);
  }, [points]);
  const wantsHorizontalScrub = (_: unknown, gesture: { dx: number; dy: number }) =>
    Math.abs(gesture.dx) > 3 && Math.abs(gesture.dx) > Math.abs(gesture.dy);
  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: wantsHorizontalScrub,
    onMoveShouldSetPanResponderCapture: wantsHorizontalScrub,
    onPanResponderGrant: (event) => {
      onScrubbingChange?.(true);
      selectAt(event.nativeEvent.locationX);
    },
    onPanResponderMove: (event) => selectAt(event.nativeEvent.locationX),
    onPanResponderRelease: () => onScrubbingChange?.(false),
    onPanResponderTerminate: () => onScrubbingChange?.(false),
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
  }), [onScrubbingChange, selectAt]);

  if (scored.length === 0) {
    return <AppText variant="caption">Grade history begins after Scalar receives a visible course total from Canvas.</AppText>;
  }

  const latest = scored[scored.length - 1]!;
  const effectiveIndex = selectedIndex === null ? scored.length - 1 : Math.min(selectedIndex, scored.length - 1);
  const selected = scored[effectiveIndex]!;
  const selectedPoint = selectedIndex === null ? null : points[effectiveIndex];
  const middle = (layout.maximum + layout.minimum) / 2;

  return (
    <View accessibilityLabel={`Grade history with ${scored.length} ${scored.length === 1 ? "snapshot" : "snapshots"}. Current grade ${formatGrade(latest.score)}.`}>
      <View style={styles.readout}>
        <AppText variant="caption">{dateLabel(selected.recordedAt)}</AppText>
        <AppText variant="label" color={palette.accent}>{formatGrade(selected.score)}</AppText>
      </View>
      <View
        style={styles.chart}
        onLayout={({ nativeEvent }) => {
          const nextWidth = nativeEvent.layout.width;
          if (nextWidth !== width) setWidth(nextWidth);
        }}
      >
        <AppText variant="caption" numberOfLines={1} adjustsFontSizeToFit style={[styles.yLabel, { width: layout.leftInset - 8, top: gradeChartInsets.top - 9 }]}>{formatGradeChartAxisLabel(layout.maximum)}</AppText>
        <AppText variant="caption" numberOfLines={1} adjustsFontSizeToFit style={[styles.yLabel, { width: layout.leftInset - 8, top: gradeChartHeight / 2 - 9 }]}>{formatGradeChartAxisLabel(middle)}</AppText>
        <AppText variant="caption" numberOfLines={1} adjustsFontSizeToFit style={[styles.yLabel, { width: layout.leftInset - 8, bottom: gradeChartInsets.bottom - 9 }]}>{formatGradeChartAxisLabel(layout.minimum)}</AppText>
        <View style={[styles.yAxis, { left: layout.leftInset }]} />
        <View style={[styles.gridLine, { left: layout.leftInset, top: gradeChartInsets.top }]} />
        <View style={[styles.gridLine, { left: layout.leftInset, top: gradeChartHeight / 2 }]} />
        <View style={[styles.gridLine, { left: layout.leftInset, bottom: gradeChartInsets.bottom }]} />
        {width > 0 && curve ? (
          <Svg width={width} height={gradeChartHeight} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Path
              d={curve}
              fill="none"
              stroke={palette.accent}
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        ) : null}
        {selectedPoint ? (
          <>
            <View style={[styles.crosshair, { left: selectedPoint.x }]} />
            <View style={[styles.selectedPoint, { left: selectedPoint.x - 6, top: selectedPoint.y - 6 }]} />
          </>
        ) : null}
        <View style={StyleSheet.absoluteFill} {...panResponder.panHandlers} />
      </View>
      <View style={styles.legend}>
        <AppText variant="caption">{dateLabel(scored[0]!.recordedAt)}</AppText>
        <AppText variant="caption">Drag to inspect</AppText>
        <AppText variant="caption">{scored.length === 1 ? "First snapshot" : dateLabel(latest.recordedAt)}</AppText>
      </View>
      <AppText variant="caption" style={styles.note}>
        {estimated.length > 1
          ? "Estimated history from assignment scores placed on their Canvas graded dates, falling back to due dates when needed; the latest point is anchored to the current Canvas total."
          : "Scalar needs at least two graded assignments with graded or due dates to estimate a trend."}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: {
    height: gradeChartHeight,
    marginTop: spacing.sm,
    position: "relative",
    overflow: "hidden",
  },
  gridLine: {
    position: "absolute",
    right: gradeChartInsets.right,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  selectedPoint: {
    position: "absolute",
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: palette.accent,
    borderWidth: 3,
    borderColor: colors.surface,
  },
  crosshair: { position: "absolute", top: gradeChartInsets.top, bottom: gradeChartInsets.bottom, width: StyleSheet.hairlineWidth, backgroundColor: palette.accent },
  yAxis: { position: "absolute", top: gradeChartInsets.top, bottom: gradeChartInsets.bottom, width: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  yLabel: { position: "absolute", left: 0, textAlign: "right" },
  readout: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  legend: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.sm,
  },
  note: { marginTop: spacing.sm },
});
