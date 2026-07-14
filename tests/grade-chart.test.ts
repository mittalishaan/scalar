import { describe, expect, it } from "vitest";

import { gradeChartIndexAtX, gradeChartLayout, gradeChartPoints, nearestGradeChartPointIndex, smoothGradeChartPath } from "@/utils/grade-chart";

describe("Scalar grade chart layout", () => {
  it("centers a single snapshot instead of clipping it at the edge", () => {
    const [point] = gradeChartPoints([92], 300);
    expect(point?.x).toBe(167);
    expect(point?.y).toBeGreaterThan(0);
    expect(point?.y).toBeLessThan(128);
  });

  it("connects scores from left to right and supports extra credit", () => {
    const points = gradeChartPoints([88, 95, 104], 300);
    expect(points.map((point) => point.x)).toEqual([44, 167, 290]);
    expect(points[2]!.y).toBeLessThan(points[1]!.y);
    expect(points[1]!.y).toBeLessThan(points[0]!.y);
  });

  it("selects the nearest snapshot while scrubbing and clamps beyond the chart", () => {
    expect(gradeChartIndexAtX(44, 300, 3)).toBe(0);
    expect(gradeChartIndexAtX(167, 300, 3)).toBe(1);
    expect(gradeChartIndexAtX(290, 300, 3)).toBe(2);
    expect(gradeChartIndexAtX(-100, 300, 3)).toBe(0);
    expect(gradeChartIndexAtX(500, 300, 3)).toBe(2);
  });

  it("draws one continuous cubic curve through the grade history", () => {
    const path = smoothGradeChartPath(gradeChartPoints([82, 91, 88, 96], 320));
    expect(path).toMatch(/^M /);
    expect(path.match(/ C /g)).toHaveLength(3);
    expect(path).not.toContain("NaN");
  });

  it("places and selects snapshots using their actual time intervals", () => {
    const layout = gradeChartLayout([80, 90, 95], 300, [0, 1, 10]);
    const expectedSecondX = layout.leftInset + (300 - layout.leftInset - 10) * 0.1;
    expect(layout.points[1]!.x).toBeCloseTo(expectedSecondX, 1);
    expect(nearestGradeChartPointIndex(layout.points, 70)).toBe(1);
    expect(nearestGradeChartPointIndex(layout.points, 280)).toBe(2);
  });

  it("scales tightly around the observed minimum and maximum grades", () => {
    const layout = gradeChartLayout([82, 90, 96], 300);
    expect(layout.minimum).toBe(81);
    expect(layout.maximum).toBe(97);
    expect(layout.points[0]!.y).toBeGreaterThan(layout.points[2]!.y);
  });

  it("reserves extra axis space for decimal grades above 100 percent", () => {
    const layout = gradeChartLayout([99.3, 100], 300);
    expect(layout.maximum).toBe(100.5);
    expect(layout.leftInset).toBeGreaterThan(44);
    expect(layout.points[0]!.x).toBe(layout.leftInset);
  });
});
