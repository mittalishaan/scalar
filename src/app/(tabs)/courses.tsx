import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Platform, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { CourseCard } from "@/components/course-card";
import { AppText, Button, Chip, EmptyState, Screen, StatusBanner } from "@/components/ui";
import { colors, spacing } from "@/constants/theme";
import { useConnections } from "@/contexts/connections-context";
import { useCourses } from "@/hooks/use-canvas-data";
import { useAcademicMetadata } from "@/hooks/use-academic-metadata";
import type { CourseWorkflowState } from "@/types/domain";
import { isMeaningfulCourse } from "@/utils/course-filter";

export default function CoursesScreen() {
  const query = useCourses();
  const { connections, loading: connectionsLoading } = useConnections();
  const [institution, setInstitution] = useState("all");
  const [state, setState] = useState<CourseWorkflowState>("current");
  const allCourses = (query.data?.items ?? []).filter(isMeaningfulCourse);
  const metadata = useAcademicMetadata([], allCourses);
  const courses = useMemo(
    () =>
      allCourses.filter(
        (course) => (institution === "all" || course.institutionId === institution) && course.workflowState === state,
      ),
    [allCourses, institution, state],
  );
  const resolvingInitialCourses = connectionsLoading || query.isPending || (allCourses.length === 0 && query.isFetching);
  return (
    <Screen
      refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} />}
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}><AppText variant="title">Grades</AppText><AppText style={styles.subtitle}>Your Canvas grades, together.</AppText></View>
        <Button label="Add" variant="secondary" onPress={() => router.push("/(onboarding)/institutions")} style={styles.add} />
      </View>
      <StatusBanner status={query.isRefetching ? "refreshing" : query.data?.status ?? "up-to-date"} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        <Chip label="All institutions" selected={institution === "all"} onPress={() => setInstitution("all")} />
        {connections.map((connection) => (
          <Chip key={connection.institutionId} label={connection.institutionName.replace(" College", "")} selected={institution === connection.institutionId} onPress={() => setInstitution(connection.institutionId)} />
        ))}
      </ScrollView>
      <View style={styles.filters}>
        {(["current", "future", "concluded"] as const).map((value) => (
          <Chip key={value} label={value[0]!.toUpperCase() + value.slice(1)} selected={state === value} onPress={() => setState(value)} />
        ))}
      </View>
      {resolvingInitialCourses ? (
        <EmptyState icon="arrow.clockwise" title="Loading courses" message="Scalar is preparing your unified Canvas view." />
      ) : courses.length ? (
        <View style={[styles.list, Platform.OS === "web" && styles.webList]}>
          {courses.map((course) => (
            <View key={course.id} style={Platform.OS === "web" ? styles.webCourseItem : undefined}>
              <CourseCard course={course} presentation={metadata.courseById.get(course.id)} />
            </View>
          ))}
        </View>
      ) : (
        <EmptyState
          icon="book.closed.fill"
          title="No courses here"
          message={`There are no ${state} courses for this filter.`}
          action="Manage connections"
          onAction={() => router.push("/connections")}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  subtitle: { color: colors.secondaryText, marginTop: spacing.xs },
  add: { minHeight: 40, paddingHorizontal: spacing.lg },
  filters: { flexDirection: "row", gap: spacing.sm },
  list: { gap: spacing.md },
  webList: { flexDirection: "row", flexWrap: "wrap" },
  webCourseItem: { flexGrow: 1, flexBasis: 430, minWidth: 0 },
});
