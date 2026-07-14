import type { CanvasConnection, GradeSnapshot } from "@/types/domain";
import { createLocalId } from "@/utils/ids";

interface CachedValue {
  value: unknown;
  updatedAt: string;
}

interface WebStore {
  connections: Record<string, CanvasConnection>;
  cache: Record<string, CachedValue>;
  gradeSnapshots: GradeSnapshot[];
}

const storagePrefix = "scalar.local-repository.v1";

const emptyStore = (): WebStore => ({
  connections: {},
  cache: {},
  gradeSnapshots: [],
});

const storageKey = (appUserId: string): string =>
  `${storagePrefix}:${encodeURIComponent(appUserId)}`;

const readStore = (appUserId: string): WebStore => {
  if (typeof localStorage === "undefined") return emptyStore();
  try {
    const raw = localStorage.getItem(storageKey(appUserId));
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<WebStore>;
    return {
      connections: parsed.connections ?? {},
      cache: parsed.cache ?? {},
      gradeSnapshots: parsed.gradeSnapshots ?? [],
    };
  } catch {
    return emptyStore();
  }
};

const writeStore = (appUserId: string, store: WebStore): void => {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(storageKey(appUserId), JSON.stringify(store));
  } catch {
    // Cloud sync remains the source of truth if browser storage is unavailable or full.
  }
};

export const localRepository = {
  async connections(appUserId: string): Promise<CanvasConnection[]> {
    return Object.values(readStore(appUserId).connections).sort((left, right) =>
      left.institutionId.localeCompare(right.institutionId),
    );
  },

  async saveConnection(appUserId: string, connection: CanvasConnection): Promise<void> {
    const store = readStore(appUserId);
    store.connections[connection.institutionId] = connection;
    writeStore(appUserId, store);
  },

  async deleteConnection(appUserId: string, institutionId: string): Promise<void> {
    const store = readStore(appUserId);
    delete store.connections[institutionId];
    writeStore(appUserId, store);
  },

  async getCache<T>(appUserId: string, key: string): Promise<T | null> {
    const cached = readStore(appUserId).cache[key];
    return cached ? (cached.value as T) : null;
  },

  async setCache(appUserId: string, key: string, value: unknown): Promise<void> {
    const store = readStore(appUserId);
    store.cache[key] = { value, updatedAt: new Date().toISOString() };
    writeStore(appUserId, store);
  },

  async clearInstitutionData(appUserId: string, institutionId: string): Promise<void> {
    const store = readStore(appUserId);
    const institutionMarker = `:${institutionId}:`;
    for (const key of Object.keys(store.cache)) {
      if (key.includes(institutionMarker)) delete store.cache[key];
    }
    store.gradeSnapshots = store.gradeSnapshots.filter(
      (snapshot) => snapshot.institutionId !== institutionId,
    );
    writeStore(appUserId, store);
  },

  async clearUserData(appUserId: string): Promise<void> {
    if (typeof localStorage === "undefined") return;
    localStorage.removeItem(storageKey(appUserId));
  },

  async migrateUserData(sourceUserId: string, targetUserId: string): Promise<void> {
    if (sourceUserId === targetUserId) return;
    const source = readStore(sourceUserId);
    const target = readStore(targetUserId);
    target.connections = { ...target.connections, ...source.connections };
    target.cache = { ...target.cache, ...source.cache };
    target.gradeSnapshots.push(
      ...source.gradeSnapshots.map((snapshot) => ({
        ...snapshot,
        id: createLocalId(),
        appUserId: targetUserId,
      })),
    );
    writeStore(targetUserId, target);
  },

  async recordGradeSnapshot(
    input: Omit<GradeSnapshot, "id" | "recordedAt" | "source">,
  ): Promise<void> {
    const store = readStore(input.appUserId);
    const previous = [...store.gradeSnapshots]
      .reverse()
      .find(
        (snapshot) =>
          snapshot.institutionId === input.institutionId &&
          snapshot.canvasCourseId === input.canvasCourseId,
      );
    if (previous?.score === input.score && previous.letterGrade === input.letterGrade) return;
    store.gradeSnapshots.push({
      ...input,
      id: createLocalId(),
      recordedAt: new Date().toISOString(),
      source: "canvas-sync",
    });
    writeStore(input.appUserId, store);
  },

  async gradeSnapshots(
    appUserId: string,
    institutionId: string,
    canvasCourseId: string,
  ): Promise<GradeSnapshot[]> {
    return readStore(appUserId)
      .gradeSnapshots.filter(
        (snapshot) =>
          snapshot.institutionId === institutionId &&
          snapshot.canvasCourseId === canvasCourseId,
      )
      .sort((left, right) => left.recordedAt.localeCompare(right.recordedAt));
  },
};
