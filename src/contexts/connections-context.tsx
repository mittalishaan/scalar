import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { useAuth } from "@/contexts/auth-context";
import { canvasErrorMessage } from "@/lib/canvas/errors";
import { mockConnections } from "@/lib/canvas/mock-data";
import { canvasDataMode, createCanvasProvider } from "@/lib/canvas/provider";
import { deleteCloudInstitution, downloadCloudInstitutions, uploadCloudInstitution, watchCloudInstitutions } from "@/lib/firebase/cloud-sync";
import { adoptDeviceOnlyCanvasData } from "@/lib/storage/account-migration";
import { localRepository } from "@/lib/storage/local-repository";
import { canvasTokenKey, tokenVault } from "@/lib/storage/token-vault";
import { courseCacheKey } from "@/services/canvas-sync";
import type { CanvasConnection, Institution, NormalizedCourse } from "@/types/domain";
import { withTimeout } from "@/utils/timeout";

interface ConnectionsContextValue {
  connections: CanvasConnection[];
  loading: boolean;
  connect(institution: Institution, token: string): Promise<CanvasConnection>;
  refresh(institutionId: string): Promise<void>;
  disconnect(institutionId: string): Promise<void>;
  deleteCachedData(institutionId: string): Promise<void>;
  reload(): Promise<void>;
}

const ConnectionsContext = createContext<ConnectionsContextValue | null>(null);

export function ConnectionsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [connections, setConnections] = useState<CanvasConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadedUserId, setLoadedUserId] = useState<string | null | undefined>(undefined);
  const mode = canvasDataMode();

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      if (!user) {
        setConnections([]);
        return;
      }
      if (mode === "mock") {
        setConnections(mockConnections);
        return;
      }
      if (!user.isLocal) {
        await withTimeout(
          adoptDeviceOnlyCanvasData(user.id),
          2_000,
          "Device-only data migration timed out.",
        ).catch(() => false);
      }
      const localConnections = await localRepository.connections(user.id);
      setConnections(localConnections);
      if (user.isLocal) return;

      const cloudSnapshots = await withTimeout(
        downloadCloudInstitutions(user.id),
        3_500,
        "Cloud course sync timed out.",
      );
      const hydrated: CanvasConnection[] = [];
      for (const snapshot of cloudSnapshots) {
        const existing = localConnections.find((item) => item.institutionId === snapshot.connection.institutionId);
        const hasLocalToken = Boolean(await tokenVault.read(user.id, snapshot.connection.institutionId));
        const baseConnection = existing ?? snapshot.connection;
        const connection: CanvasConnection = {
          ...baseConnection,
          tokenStorageKey: canvasTokenKey(user.id, snapshot.connection.institutionId),
          status: hasLocalToken
            ? baseConnection.status === "connection-expired" ? "up-to-date" : baseConnection.status ?? "up-to-date"
            : "connection-expired",
        };
        await localRepository.saveConnection(user.id, connection);
        if (snapshot.courses.length) {
          await localRepository.setCache(user.id, courseCacheKey(connection.institutionId), snapshot.courses);
        }
        hydrated.push(connection);
      }
      for (const connection of localConnections) {
        if (cloudSnapshots.some((snapshot) => snapshot.connection.institutionId === connection.institutionId)) continue;
        const cachedCourses = await localRepository.getCache<NormalizedCourse[]>(user.id, courseCacheKey(connection.institutionId)) ?? [];
        await withTimeout(
          uploadCloudInstitution(user.id, connection, cachedCourses),
          3_500,
          "Cloud connection upload timed out.",
        ).catch(() => undefined);
      }
      const merged = [...hydrated, ...localConnections].filter(
        (connection, index, items) => items.findIndex((item) => item.institutionId === connection.institutionId) === index,
      );
      setConnections(merged);
    } catch {
      // Local connections were published before the cloud request. A failed or
      // unavailable cloud sync must never prevent Scalar from starting.
    } finally {
      setLoadedUserId(user?.id ?? null);
      setLoading(false);
    }
  }, [mode, user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (!user || user.isLocal || mode === "mock") return;
    return watchCloudInstitutions(user.id, () => void reload());
  }, [mode, reload, user]);

  const connect = useCallback(
    async (institution: Institution, token: string): Promise<CanvasConnection> => {
      if (!user) throw new Error("Sign in to Scalar before connecting Canvas.");
      if (!token.trim()) throw new Error("Enter the Canvas access token.");
      if (mode === "mock") {
        const connection = mockConnections.find((item) => item.institutionId === institution.id);
        if (!connection) throw new Error("This institution is not included in Scalar preview data.");
        return connection;
      }
      const previousToken = await tokenVault.read(user.id, institution.id);
      await tokenVault.save(user.id, institution.id, token);
      const pending: CanvasConnection = {
        institutionId: institution.id,
        institutionName: institution.name,
        canvasBaseUrl: institution.canvasBaseUrl,
        tokenStorageKey: canvasTokenKey(user.id, institution.id),
        status: "refreshing",
      };
      try {
        const canvasUser = await createCanvasProvider(user.id).validateConnection(pending);
        const now = new Date().toISOString();
        const connection: CanvasConnection = {
          ...pending,
          canvasUserId: canvasUser.canvasId,
          canvasUserName: canvasUser.name,
          connectedAt: connections.find((item) => item.institutionId === institution.id)?.connectedAt ?? now,
          lastSuccessfulSync: now,
          status: "up-to-date",
        };
        await localRepository.saveConnection(user.id, connection);
        const cachedCourses = await localRepository.getCache<NormalizedCourse[]>(user.id, courseCacheKey(connection.institutionId)) ?? [];
        void uploadCloudInstitution(user.id, connection, cachedCourses).catch(() => undefined);
        await reload();
        return connection;
      } catch (error) {
        if (previousToken) await tokenVault.save(user.id, institution.id, previousToken);
        else await tokenVault.remove(user.id, institution.id);
        throw new Error(canvasErrorMessage(error, institution.name));
      }
    },
    [connections, mode, reload, user],
  );

  const refresh = useCallback(
    async (institutionId: string) => {
      if (!user) return;
      const connection = connections.find((item) => item.institutionId === institutionId);
      if (!connection) return;
      try {
        await createCanvasProvider(user.id).validateConnection(connection);
        const updatedConnection: CanvasConnection = {
          ...connection,
          lastSuccessfulSync: new Date().toISOString(),
          status: "up-to-date",
        };
        await localRepository.saveConnection(user.id, updatedConnection);
        const cachedCourses = await localRepository.getCache<NormalizedCourse[]>(user.id, courseCacheKey(connection.institutionId)) ?? [];
        void uploadCloudInstitution(user.id, updatedConnection, cachedCourses).catch(() => undefined);
        await reload();
      } catch (error) {
        throw new Error(canvasErrorMessage(error, connection.institutionName));
      }
    },
    [connections, reload, user],
  );

  const disconnect = useCallback(
    async (institutionId: string) => {
      if (!user || mode === "mock") return;
      await tokenVault.remove(user.id, institutionId);
      await localRepository.deleteConnection(user.id, institutionId);
      await localRepository.clearInstitutionData(user.id, institutionId);
      void deleteCloudInstitution(user.id, institutionId).catch(() => undefined);
      await reload();
    },
    [mode, reload, user],
  );

  const deleteCachedData = useCallback(
    async (institutionId: string) => {
      if (!user) return;
      await localRepository.clearInstitutionData(user.id, institutionId);
    },
    [user],
  );

  const value = useMemo(
    () => ({
      connections,
      loading: loading || loadedUserId !== (user?.id ?? null),
      connect,
      refresh,
      disconnect,
      deleteCachedData,
      reload,
    }),
    [connect, connections, deleteCachedData, disconnect, loadedUserId, loading, refresh, reload, user?.id],
  );

  return <ConnectionsContext.Provider value={value}>{children}</ConnectionsContext.Provider>;
}

export const useConnections = (): ConnectionsContextValue => {
  const context = useContext(ConnectionsContext);
  if (!context) throw new Error("useConnections must be used inside ConnectionsProvider.");
  return context;
};
