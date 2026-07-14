import { canvasDataMode, createCanvasProvider } from "@/lib/canvas/provider";
import { CanvasError } from "@/lib/canvas/errors";
import {
  downloadCloudCourseAssignments,
  downloadCloudUpcoming,
  uploadCloudCourseAssignments,
  uploadCloudInstitution,
  uploadCloudUpcoming,
} from "@/lib/firebase/cloud-sync";
import { localRepository } from "@/lib/storage/local-repository";
import type { CanvasConnection, NormalizedAssignment, NormalizedCourse, SyncStatus } from "@/types/domain";
import { uniqueById } from "@/utils/collections";
import { isMeaningfulCourse } from "@/utils/course-filter";
import { nextDueAssignment } from "@/utils/upcoming";
import { withTimeout } from "@/utils/timeout";
import { displayedLetterGrade, latestIsoTimestamp } from "@/utils/grades";

export interface SyncResult<T> {
  items: T[];
  status: SyncStatus;
  failedInstitutions: string[];
}

const failureStatus = (error: unknown): "offline" | "connection-expired" =>
  error instanceof CanvasError && (error.code === "invalid-token" || error.code === "expired-token")
    ? "connection-expired"
    : "offline";

export const courseCacheKey = (institutionId: string): string => `canvas:${institutionId}:courses`;
const assignmentCacheKey = (institutionId: string, courseId: string): string =>
  `canvas:${institutionId}:assignments:${courseId}`;
const upcomingCacheKey = (institutionId: string, start: Date): string =>
  `canvas:${institutionId}:upcoming:${start.toISOString().slice(0, 10)}`;

export const loadCachedCourses = async (
  appUserId: string,
  connections: CanvasConnection[],
): Promise<SyncResult<NormalizedCourse>> => {
  const cached = await Promise.all(
    connections.map((connection) =>
      localRepository.getCache<NormalizedCourse[]>(appUserId, courseCacheKey(connection.institutionId)),
    ),
  );
  return {
    items: uniqueById(cached.flatMap((items) => items ?? [])).filter(isMeaningfulCourse),
    status: "up-to-date",
    failedInstitutions: [],
  };
};

export const loadCachedCourseAssignments = async (
  appUserId: string,
  institutionId: string,
  courseId: string,
): Promise<SyncResult<NormalizedAssignment>> => {
  const cached = await localRepository.getCache<NormalizedAssignment[]>(appUserId, assignmentCacheKey(institutionId, courseId));
  const local = uniqueById(cached ?? []);
  if (local.length) {
    if (cached && local.length !== cached.length) {
      await localRepository.setCache(appUserId, assignmentCacheKey(institutionId, courseId), local);
    }
    return { items: local, status: "up-to-date", failedInstitutions: [] };
  }
  try {
    const cloud = await withTimeout(
      downloadCloudCourseAssignments(appUserId, institutionId, courseId),
      3_500,
      "Cloud assignments timed out.",
    );
    const items = uniqueById(cloud);
    if (items.length) await localRepository.setCache(appUserId, assignmentCacheKey(institutionId, courseId), items);
    return { items, status: items.length ? "up-to-date" : "offline", failedInstitutions: [] };
  } catch {
    return { items: [], status: "offline", failedInstitutions: [institutionId] };
  }
};

export const loadCachedUpcomingAssignments = async (
  appUserId: string,
  connections: CanvasConnection[],
  start: Date,
): Promise<SyncResult<NormalizedAssignment>> => {
  const local = uniqueById((await Promise.all(
    connections.map((connection) =>
      localRepository.getCache<NormalizedAssignment[]>(appUserId, upcomingCacheKey(connection.institutionId, start)),
    ),
  )).flatMap((items) => items ?? []));
  try {
    const cloud = await withTimeout(
      downloadCloudUpcoming(appUserId, connections.map((connection) => connection.institutionId)),
      3_500,
      "Cloud upcoming assignments timed out.",
    );
    const items = uniqueById([...local, ...cloud]).filter((assignment) => assignment.name !== "Untitled assignment");
    return { items, status: "up-to-date", failedInstitutions: [] };
  } catch {
    return { items: local, status: local.length ? "up-to-date" : "offline", failedInstitutions: [] };
  }
};

export const syncCourses = async (
  appUserId: string,
  connections: CanvasConnection[],
  signal?: AbortSignal,
): Promise<SyncResult<NormalizedCourse>> => {
  const provider = createCanvasProvider(appUserId);
  const settled = await Promise.allSettled(
    connections.map(async (connection) => {
      try {
        const cachedCourses =
          (await localRepository.getCache<NormalizedCourse[]>(
            appUserId,
            courseCacheKey(connection.institutionId),
          )) ?? [];
        const [courseItems, recentGradeUpdates] = await Promise.all([
          provider.getCourses(connection, signal),
          provider.getRecentGradeUpdates(connection, signal).catch(() => []),
        ]);
        const rawCourses = uniqueById(courseItems).filter(isMeaningfulCourse);
        const cachedByCanvasId = new Map(cachedCourses.map((course) => [course.canvasId, course]));
        const latestUpdateByCanvasId = new Map<string, string>();
        for (const update of recentGradeUpdates) {
          const latest = latestIsoTimestamp([
            latestUpdateByCanvasId.get(update.canvasCourseId),
            update.gradedAt,
          ]);
          if (latest) latestUpdateByCanvasId.set(update.canvasCourseId, latest);
        }
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const end = new Date(start);
        end.setDate(end.getDate() + 60);
        let upcoming: NormalizedAssignment[] = [];
        try {
          upcoming = uniqueById(await provider.getUpcomingAssignments(connection, start, end, signal));
          await localRepository.setCache(appUserId, upcomingCacheKey(connection.institutionId, start), upcoming);
        } catch {
          upcoming = (await localRepository.getCache<NormalizedAssignment[]>(
            appUserId,
            upcomingCacheKey(connection.institutionId, start),
          )) ?? [];
        }
        const now = new Date();
        const initialNext = new Map(rawCourses.map((course) => [
          course.canvasId,
          nextDueAssignment(upcoming, course.canvasId, now),
        ]));
        const missing = rawCourses.filter((course) => !initialNext.get(course.canvasId));
        const recovered = await Promise.all(missing.map(async (course) => {
          try {
            const cachedAssignments = await localRepository.getCache<NormalizedAssignment[]>(
              appUserId,
              assignmentCacheKey(connection.institutionId, course.canvasId),
            );
            const cachedNext = nextDueAssignment(cachedAssignments ?? [], course.canvasId, now);
            if (cachedNext) return [course.canvasId, cachedNext] as const;
            return [course.canvasId, await provider.getNextAssignment(
              connection,
              course.canvasId,
              course.name,
              signal,
            )] as const;
          } catch {
            return [course.canvasId, null] as const;
          }
        }));
        recovered.forEach(([courseId, assignment]) => {
          if (assignment) initialNext.set(courseId, assignment);
        });
        const courses = rawCourses.map((course) => {
          const next = initialNext.get(course.canvasId) ?? null;
          return {
            ...course,
            nextAssignment: next ? { id: next.id, name: next.name, dueAt: next.dueAt } : null,
            latestGradeUpdatedAt: latestIsoTimestamp([
              latestUpdateByCanvasId.get(course.canvasId),
              cachedByCanvasId.get(course.canvasId)?.latestGradeUpdatedAt,
            ]),
          };
        });
        await localRepository.setCache(appUserId, courseCacheKey(connection.institutionId), courses);
        await withTimeout(
          uploadCloudInstitution(appUserId, connection, courses),
          3_500,
          "Cloud course upload timed out.",
        ).catch(() => undefined);
        if (canvasDataMode() !== "mock") {
          await Promise.all(
            courses.map((course) =>
              localRepository.recordGradeSnapshot({
                appUserId,
                institutionId: course.institutionId,
                canvasCourseId: course.canvasId,
                score: course.grade.currentScore,
                letterGrade: displayedLetterGrade(course.grade.currentGrade, course.grade.currentScore),
              }),
            ),
          );
        }
        return { courses, cached: false, institutionId: connection.institutionId };
      } catch (error) {
        const cached =
          (await localRepository.getCache<NormalizedCourse[]>(
            appUserId,
            courseCacheKey(connection.institutionId),
          )) ?? [];
        return { courses: cached, cached: true, institutionId: connection.institutionId, failure: failureStatus(error) };
      }
    }),
  );
  const values = settled.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));
  const failures = values.filter((value) => value.cached);
  const failed = failures.map((value) => value.institutionId);
  const status: SyncStatus = failed.length === 0
    ? "up-to-date"
    : failed.length < connections.length
      ? "partial"
      : failures.every((value) => value.failure === "connection-expired")
        ? "connection-expired"
        : "offline";
  return {
    items: uniqueById(values.flatMap((value) => value.courses)),
    status,
    failedInstitutions: failed,
  };
};

export const syncCourseAssignments = async (
  appUserId: string,
  connection: CanvasConnection,
  courseId: string,
  signal?: AbortSignal,
  courseName?: string,
): Promise<SyncResult<NormalizedAssignment>> => {
  const key = assignmentCacheKey(connection.institutionId, courseId);
  try {
    const items = uniqueById(
      (await createCanvasProvider(appUserId).getCourseAssignments(connection, courseId, signal)).map((item) => ({
        ...item,
        courseName: courseName ?? item.courseName,
      })),
    );
    await localRepository.setCache(appUserId, key, items);
    void uploadCloudCourseAssignments(appUserId, connection.institutionId, courseId, items).catch(() => undefined);
    return { items, status: "up-to-date", failedInstitutions: [] };
  } catch (error) {
    let items = uniqueById((await localRepository.getCache<NormalizedAssignment[]>(appUserId, key)) ?? []);
    if (!items.length) {
      items = uniqueById(await withTimeout(
        downloadCloudCourseAssignments(appUserId, connection.institutionId, courseId),
        3_500,
        "Cloud assignments timed out.",
      ).catch(() => []));
      if (items.length) await localRepository.setCache(appUserId, key, items);
    }
    return { items, status: failureStatus(error), failedInstitutions: [connection.institutionId] };
  }
};

export const syncUpcomingAssignments = async (
  appUserId: string,
  connections: CanvasConnection[],
  start: Date,
  end: Date,
  signal?: AbortSignal,
): Promise<SyncResult<NormalizedAssignment>> => {
  const provider = createCanvasProvider(appUserId);
  const settled = await Promise.all(
    connections.map(async (connection) => {
      const key = upcomingCacheKey(connection.institutionId, start);
      try {
        const items = await provider.getUpcomingAssignments(connection, start, end, signal);
        await localRepository.setCache(appUserId, key, items);
        void uploadCloudUpcoming(appUserId, connection.institutionId, items).catch(() => undefined);
        return { items, cached: false, institutionId: connection.institutionId };
      } catch (error) {
        let items = (await localRepository.getCache<NormalizedAssignment[]>(appUserId, key)) ?? [];
        if (!items.length) {
          items = await withTimeout(
            downloadCloudUpcoming(appUserId, [connection.institutionId]),
            3_500,
            "Cloud upcoming assignments timed out.",
          ).catch(() => []);
          if (items.length) await localRepository.setCache(appUserId, key, items);
        }
        return {
          items,
          cached: true,
          institutionId: connection.institutionId,
          failure: failureStatus(error),
        };
      }
    }),
  );
  const failures = settled.filter((value) => value.cached);
  const failed = failures.map((value) => value.institutionId);
  const status: SyncStatus = failed.length === 0
    ? "up-to-date"
    : failed.length < connections.length
      ? "partial"
      : failures.every((value) => value.failure === "connection-expired")
        ? "connection-expired"
        : "offline";
  return {
    items: uniqueById(settled.flatMap((value) => value.items)),
    status,
    failedInstitutions: failed,
  };
};
