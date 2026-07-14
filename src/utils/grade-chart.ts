export const gradeChartHeight = 148;

export const gradeChartInsets = { left: 44, right: 10, top: 12, bottom: 18 } as const;

export interface GradeChartPoint {
  x: number;
  y: number;
  score: number;
}

export interface GradeChartLayout {
  points: GradeChartPoint[];
  minimum: number;
  maximum: number;
  leftInset: number;
}

export const formatGradeChartAxisLabel = (value: number): string => `${Number(value.toFixed(1))}%`;

const axisLeftInset = (minimum: number, maximum: number): number => {
  const middle = (minimum + maximum) / 2;
  const widestLabel = Math.max(
    ...[maximum, middle, minimum].map((value) => formatGradeChartAxisLabel(value).length),
  );
  return Math.max(gradeChartInsets.left, widestLabel * 8 + 12);
};

export const gradeChartLayout = (scores: number[], width: number, timestamps?: number[]): GradeChartLayout => {
  if (!scores.length) return { points: [], minimum: 0, maximum: 100, leftInset: gradeChartInsets.left };
  const low = Math.min(...scores);
  const high = Math.max(...scores);
  const spread = high - low;
  const padding = spread === 0 ? 1 : Math.max(0.5, spread * 0.05);
  const minimum = Math.max(0, Math.floor((low - padding) * 2) / 2);
  const maximum = Math.max(minimum + 1, Math.ceil((high + padding) * 2) / 2);
  const leftInset = axisLeftInset(minimum, maximum);
  if (width <= leftInset + gradeChartInsets.right) return { points: [], minimum, maximum, leftInset };
  const plotWidth = width - leftInset - gradeChartInsets.right;
  const plotHeight = gradeChartHeight - gradeChartInsets.top - gradeChartInsets.bottom;

  const hasTimeScale = timestamps?.length === scores.length && timestamps.every(Number.isFinite);
  const firstTime = hasTimeScale ? timestamps[0]! : 0;
  const timeSpan = hasTimeScale ? timestamps[timestamps.length - 1]! - firstTime : 0;
  const points = scores.map((score, index) => {
    const ratio = scores.length === 1
      ? 0.5
      : hasTimeScale && timeSpan > 0
        ? (timestamps[index]! - firstTime) / timeSpan
        : index / (scores.length - 1);
    return {
      x: leftInset + ratio * plotWidth,
      y: gradeChartInsets.top + ((maximum - score) / (maximum - minimum)) * plotHeight,
      score,
    };
  });
  return { points, minimum, maximum, leftInset };
};

export const gradeChartPoints = (scores: number[], width: number): GradeChartPoint[] =>
  gradeChartLayout(scores, width).points;

export const gradeChartIndexAtX = (locationX: number, width: number, pointCount: number): number | null => {
  if (pointCount <= 0 || width <= gradeChartInsets.left + gradeChartInsets.right) return null;
  const plotWidth = width - gradeChartInsets.left - gradeChartInsets.right;
  const ratio = Math.max(0, Math.min(1, (locationX - gradeChartInsets.left) / plotWidth));
  return Math.round(ratio * (pointCount - 1));
};

export const nearestGradeChartPointIndex = (points: GradeChartPoint[], locationX: number): number | null => {
  if (!points.length) return null;
  let nearestIndex = 0;
  let nearestDistance = Math.abs(points[0]!.x - locationX);
  for (let index = 1; index < points.length; index += 1) {
    const distance = Math.abs(points[index]!.x - locationX);
    if (distance < nearestDistance) {
      nearestIndex = index;
      nearestDistance = distance;
    }
  }
  return nearestIndex;
};

const pathNumber = (value: number): string => Number(value.toFixed(2)).toString();

export const smoothGradeChartPath = (points: GradeChartPoint[]): string => {
  if (!points.length) return "";
  if (points.length === 1) return `M ${pathNumber(points[0]!.x)} ${pathNumber(points[0]!.y)}`;
  const top = gradeChartInsets.top;
  const bottom = gradeChartHeight - gradeChartInsets.bottom;
  const clampY = (value: number) => Math.max(top, Math.min(bottom, value));
  let path = `M ${pathNumber(points[0]!.x)} ${pathNumber(points[0]!.y)}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[Math.max(0, index - 1)]!;
    const current = points[index]!;
    const next = points[index + 1]!;
    const following = points[Math.min(points.length - 1, index + 2)]!;
    const controlOneX = current.x + (next.x - previous.x) / 6;
    const controlOneY = clampY(current.y + (next.y - previous.y) / 6);
    const controlTwoX = next.x - (following.x - current.x) / 6;
    const controlTwoY = clampY(next.y - (following.y - current.y) / 6);
    path += ` C ${pathNumber(controlOneX)} ${pathNumber(controlOneY)}, ${pathNumber(controlTwoX)} ${pathNumber(controlTwoY)}, ${pathNumber(next.x)} ${pathNumber(next.y)}`;
  }
  return path;
};
