import { useRef } from "react";
import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/contexts/auth-context";
import { useConnections } from "@/contexts/connections-context";
import { mockSnapshots } from "@/lib/canvas/mock-data";
import { canvasDataMode } from "@/lib/canvas/provider";
import { localRepository } from "@/lib/storage/local-repository";
import {
  loadCachedCourseAssignments,
  loadCachedCourses,
  loadCachedUpcomingAssignments,
  syncCourseAssignments,
  syncCourses,
  syncUpcomingAssignments,
} from "@/services/canvas-sync";
import { preferUsableSyncResult } from "@/utils/sync-result";

export const useCourses = () => {
  const { user } = useAuth();
  const { connections } = useConnections();
  const lastNonEmpty = useRef<{
    userId: string;
    data: Awaited<ReturnType<typeof syncCourses>>;
  } | null>(null);
  const connectionKey = connections.map((item) => item.institutionId).join(",");
  const refreshableConnections = connections.filter((item) => item.status !== "connection-expired");
  const refreshableKey = refreshableConnections.map((item) => item.institutionId).join(",");
  const cached = useQuery({
    queryKey: ["courses-cache", user?.id, connectionKey],
    queryFn: () => loadCachedCourses(user!.id, connections),
    enabled: Boolean(user && connections.length),
    staleTime: Number.POSITIVE_INFINITY,
  });
  const refresh = useQuery({
    queryKey: ["courses-refresh", user?.id, refreshableKey],
    queryFn: ({ signal }) => syncCourses(user!.id, refreshableConnections, signal),
    enabled: Boolean(user && refreshableConnections.length),
    staleTime: 60_000,
    refetchOnReconnect: true,
  });
  if (lastNonEmpty.current?.userId !== user?.id) lastNonEmpty.current = null;
  const candidate = preferUsableSyncResult(refresh.data, cached.data);
  if (user && candidate?.items.length && candidate.status !== "offline") {
    lastNonEmpty.current = { userId: user.id, data: candidate };
  }
  const data = candidate?.status === "offline" && lastNonEmpty.current
    ? lastNonEmpty.current.data
    : candidate?.items.length
      ? candidate
      : lastNonEmpty.current?.data ?? candidate;
  return {
    ...refresh,
    data,
    isPending: !data && (refresh.isPending || cached.isPending),
    isFetching: refresh.isFetching || cached.isFetching,
    isRefetching: refresh.isFetching && Boolean(data),
  };
};

export const useCourseAssignments = (institutionId: string, courseId: string, courseName?: string) => {
  const { user } = useAuth();
  const { connections } = useConnections();
  const connection = connections.find((item) => item.institutionId === institutionId);
  const canRefreshCanvas = connection?.status !== "connection-expired";
  const cached = useQuery({
    queryKey: ["course-assignments-cache", user?.id, institutionId, courseId],
    queryFn: () => loadCachedCourseAssignments(user!.id, institutionId, courseId),
    enabled: Boolean(user && connection && courseId),
    staleTime: Number.POSITIVE_INFINITY,
  });
  const refresh = useQuery({
    queryKey: ["course-assignments-refresh", user?.id, institutionId, courseId],
    queryFn: ({ signal }) => syncCourseAssignments(user!.id, connection!, courseId, signal, courseName),
    enabled: Boolean(user && connection && canRefreshCanvas && courseId),
    staleTime: 60_000,
    refetchOnReconnect: true,
  });
  const data = preferUsableSyncResult(refresh.data, cached.data);
  return {
    ...refresh,
    data,
    isPending: !data && (refresh.isPending || cached.isPending),
    isRefetching: refresh.isFetching && Boolean(data),
  };
};

export const useUpcomingAssignments = (days = 8) => {
  const { user } = useAuth();
  const { connections } = useConnections();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + days);
  end.setHours(23, 59, 59, 999);
  const connectionKey = connections.map((item) => item.institutionId).join(",");
  const refreshableConnections = connections.filter((item) => item.status !== "connection-expired");
  const refreshableKey = refreshableConnections.map((item) => item.institutionId).join(",");
  const cached = useQuery({
    queryKey: ["upcoming-cache-v2", user?.id, connectionKey, days],
    queryFn: () => loadCachedUpcomingAssignments(user!.id, connections, start),
    enabled: Boolean(user && connections.length),
    staleTime: Number.POSITIVE_INFINITY,
  });
  const refresh = useQuery({
    queryKey: ["upcoming-refresh-v2", user?.id, refreshableKey, days],
    queryFn: ({ signal }) => syncUpcomingAssignments(user!.id, refreshableConnections, start, end, signal),
    enabled: Boolean(user && refreshableConnections.length),
    staleTime: 60_000,
    refetchOnReconnect: true,
  });
  const data = preferUsableSyncResult(refresh.data, cached.data);
  return {
    ...refresh,
    data,
    isPending: !data && (refresh.isPending || cached.isPending),
    isRefetching: refresh.isFetching && Boolean(data),
  };
};

export const useAllAssignments = () => useUpcomingAssignments(30);

export const useGradeSnapshots = (institutionId: string, courseId: string, syncVersion = "") => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["grade-snapshots", user?.id, institutionId, courseId, syncVersion],
    queryFn: () =>
      canvasDataMode() === "mock"
        ? mockSnapshots(user!.id, courseId)
        : localRepository.gradeSnapshots(user!.id, institutionId, courseId),
    enabled: Boolean(user && institutionId && courseId),
  });
};
