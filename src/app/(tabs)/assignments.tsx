import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, PanResponder, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { AssignmentRow } from "@/components/assignment-row";
import { AppText, Card, Chip, EmptyState, Screen, StatusBanner } from "@/components/ui";
import { colors, palette, radii, spacing } from "@/constants/theme";
import { useConnections } from "@/contexts/connections-context";
import { useAllAssignments, useCourses } from "@/hooks/use-canvas-data";
import { useAcademicMetadata } from "@/hooks/use-academic-metadata";
import type { NormalizedAssignment } from "@/types/domain";
import { uniqueById } from "@/utils/collections";

type ViewMode = "list" | "calendar";

const viewModes: ViewMode[] = ["list", "calendar"];

function SlidingViewMode({ value, onChange }: { value: ViewMode; onChange: (value: ViewMode) => void }) {
  const [width, setWidth] = useState(0);
  const thumbX = useRef(new Animated.Value(0)).current;
  const dragStart = useRef(0);
  const itemWidth = Math.max(0, (width - 6) / viewModes.length);

  const moveThumb = useCallback((next: ViewMode) => {
    if (!itemWidth) return;
    Animated.spring(thumbX, {
      toValue: next === "list" ? 0 : itemWidth,
      stiffness: 320,
      damping: 30,
      mass: 0.7,
      useNativeDriver: true,
    }).start();
  }, [itemWidth, thumbX]);

  useEffect(() => moveThumb(value), [moveThumb, value]);

  const select = useCallback((next: ViewMode) => {
    moveThumb(next);
    if (next !== value) onChange(next);
  }, [moveThumb, onChange, value]);

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_event, gesture) =>
      Math.abs(gesture.dx) > 5 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
    onMoveShouldSetPanResponderCapture: (_event, gesture) =>
      Math.abs(gesture.dx) > 5 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
    onPanResponderGrant: () => {
      dragStart.current = value === "list" ? 0 : itemWidth;
      thumbX.stopAnimation();
    },
    onPanResponderMove: (_event, gesture) => {
      thumbX.setValue(Math.max(0, Math.min(itemWidth, dragStart.current + gesture.dx)));
    },
    onPanResponderRelease: (_event, gesture) => {
      const position = Math.max(0, Math.min(itemWidth, dragStart.current + gesture.dx));
      select(position >= itemWidth / 2 ? "calendar" : "list");
    },
    onPanResponderTerminate: () => moveThumb(value),
    onPanResponderTerminationRequest: () => false,
  }), [itemWidth, moveThumb, select, thumbX, value]);

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={styles.segment}
      {...panResponder.panHandlers}
    >
      {itemWidth ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.segmentThumb, { width: itemWidth, transform: [{ translateX: thumbX }] }]}
        />
      ) : null}
      {viewModes.map((mode) => {
        const selected = mode === value;
        return (
          <Pressable
            key={mode}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => select(mode)}
            style={styles.segmentItem}
          >
            <AppText variant="label" color={selected ? palette.white : String(colors.secondaryText)}>
              {mode === "list" ? "List" : "Calendar"}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const startOfDay = (date: Date): Date => {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
};

const dayKey = (value: string | null): string => (value ? startOfDay(new Date(value)).toISOString().slice(0, 10) : "none");

const sectionFor = (assignment: NormalizedAssignment): string => {
  if (!assignment.dueAt) return "No due date";
  const today = startOfDay(new Date());
  const due = startOfDay(new Date(assignment.dueAt));
  const days = Math.round((due.getTime() - today.getTime()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days <= 6) return "Later this week";
  return "Next week";
};

export default function AssignmentsScreen() {
  const query = useAllAssignments();
  const courseQuery = useCourses();
  const { connections } = useConnections();
  const [mode, setMode] = useState<ViewMode>("list");
  const [institutionId, setInstitutionId] = useState("all");
  const [courseId, setCourseId] = useState("all");
  const [selectedDay, setSelectedDay] = useState(dayKey(new Date().toISOString()));
  const days = useMemo(() => Array.from({ length: 8 }, (_, index) => { const date = new Date(); date.setDate(date.getDate() + index); return date; }), []);
  const filtered = useMemo(() => {
    const end = new Date(); end.setDate(end.getDate() + 8); end.setHours(23, 59, 59, 999);
    return uniqueById(query.data?.items ?? [])
      .filter((item) => institutionId === "all" || item.institutionId === institutionId)
      .filter((item) => courseId === "all" || item.courseId === courseId)
      .filter((item) => !item.dueAt || (new Date(item.dueAt) >= startOfDay(new Date()) && new Date(item.dueAt) <= end))
      .sort((a, b) => (a.dueAt ? new Date(a.dueAt).getTime() : Number.MAX_SAFE_INTEGER) - (b.dueAt ? new Date(b.dueAt).getTime() : Number.MAX_SAFE_INTEGER));
  }, [courseId, institutionId, query.data?.items]);
  const sectionNames = ["Today", "Tomorrow", "Later this week", "Next week", "No due date"];
  const courses = (courseQuery.data?.items ?? []).filter((course) => institutionId === "all" || course.institutionId === institutionId);
  const metadata = useAcademicMetadata(filtered, courses);
  const selectedDayAssignments = useMemo(
    () => filtered.filter((item) => dayKey(item.dueAt) === selectedDay),
    [filtered, selectedDay],
  );
  return (
    <Screen>
      <View><AppText variant="title">Assignments</AppText><AppText style={styles.subtitle}>Today and the next seven days.</AppText></View>
      <SlidingViewMode value={mode} onChange={setMode} />
      <StatusBanner status={query.isRefetching ? "refreshing" : query.data?.status ?? "up-to-date"} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        <Chip label="All institutions" selected={institutionId === "all"} onPress={() => { setInstitutionId("all"); setCourseId("all"); }} />
        {connections.map((item) => <Chip key={item.institutionId} label={item.institutionName.replace(" College", "")} selected={institutionId === item.institutionId} onPress={() => { setInstitutionId(item.institutionId); setCourseId("all"); }} />)}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        <Chip label="All courses" selected={courseId === "all"} onPress={() => setCourseId("all")} />
        {courses.map((course) => <Chip key={course.id} label={course.code} selected={courseId === course.id} onPress={() => setCourseId(course.id)} />)}
      </ScrollView>
      {mode === "calendar" ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.calendar}>
            {days.map((date) => {
              const key = dayKey(date.toISOString());
              const count = filtered.filter((item) => dayKey(item.dueAt) === key).length;
              const selected = selectedDay === key;
              return (
                <Pressable key={key} accessibilityState={{ selected }} onPress={() => setSelectedDay(key)} style={[styles.day, selected && styles.daySelected]}>
                  <AppText variant="caption" style={selected && styles.dayText}>{date.toLocaleDateString(undefined, { weekday: "short" })}</AppText>
                  <AppText variant="heading" style={selected && styles.dayText}>{date.getDate()}</AppText>
                  <View style={[styles.dot, count === 0 && { opacity: 0 }, selected && { backgroundColor: palette.white }]} />
                </Pressable>
              );
            })}
          </ScrollView>
          <Card style={selectedDayAssignments.length ? undefined : styles.emptyDayCard}>
            {selectedDayAssignments.length ? (
              selectedDayAssignments.map((item) => <AssignmentRow key={item.id} assignment={item} presentation={metadata.assignmentById.get(item.id)} />)
            ) : (
              <EmptyState icon="calendar" title="A clear day" message="No assignments are due on this date." />
            )}
          </Card>
        </>
      ) : query.isPending ? (
        <EmptyState icon="arrow.clockwise" title="Loading assignments" message="Scalar is gathering assignments across your courses." />
      ) : filtered.length ? (
        <View style={styles.sections}>
          {sectionNames.map((section) => {
            const items = filtered.filter((assignment) => sectionFor(assignment) === section);
            return items.length ? <View key={section} style={styles.section}><AppText variant="heading">{section}</AppText><Card>{items.map((item) => <AssignmentRow key={item.id} assignment={item} presentation={metadata.assignmentById.get(item.id)} />)}</Card></View> : null;
          })}
        </View>
      ) : (
        <EmptyState icon="checklist" title="Nothing due" message="No assignments match these filters for the next seven days." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: { color: colors.secondaryText, marginTop: spacing.xs },
  segment: { position: "relative", flexDirection: "row", padding: 3, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, overflow: "hidden" },
  segmentThumb: { position: "absolute", left: 3, top: 3, bottom: 3, borderRadius: 11, backgroundColor: palette.accent },
  segmentItem: { zIndex: 1, flex: 1, alignItems: "center", paddingVertical: spacing.sm, borderRadius: 11 },
  filters: { flexDirection: "row", gap: spacing.sm },
  calendar: { gap: spacing.sm }, day: { width: 58, height: 78, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, alignItems: "center", justifyContent: "center", gap: 2 },
  daySelected: { backgroundColor: palette.accent, borderColor: palette.accent }, dayText: { color: palette.white },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: palette.accent },
  emptyDayCard: { padding: 0, overflow: "hidden" },
  sections: { gap: spacing.xl }, section: { gap: spacing.sm },
});
