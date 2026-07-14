import * as SQLite from "expo-sqlite";

import type { CanvasConnection, GradeSnapshot } from "@/types/domain";
import { createLocalId } from "@/utils/ids";

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

const database = async (): Promise<SQLite.SQLiteDatabase> => {
  databasePromise ??= SQLite.openDatabaseAsync("scalar-local.db");
  const db = await databasePromise;
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS canvas_connections (
      app_user_id TEXT NOT NULL,
      institution_id TEXT NOT NULL,
      metadata_json TEXT NOT NULL,
      PRIMARY KEY (app_user_id, institution_id)
    );
    CREATE TABLE IF NOT EXISTS entity_cache (
      app_user_id TEXT NOT NULL,
      cache_key TEXT NOT NULL,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (app_user_id, cache_key)
    );
    CREATE TABLE IF NOT EXISTS grade_snapshots (
      id TEXT PRIMARY KEY NOT NULL,
      app_user_id TEXT NOT NULL,
      institution_id TEXT NOT NULL,
      canvas_course_id TEXT NOT NULL,
      score REAL,
      letter_grade TEXT,
      recorded_at TEXT NOT NULL,
      source TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS grade_snapshot_course
      ON grade_snapshots(app_user_id, institution_id, canvas_course_id, recorded_at);
  `);
  return db;
};

export const localRepository = {
  async connections(appUserId: string): Promise<CanvasConnection[]> {
    const db = await database();
    const rows = await db.getAllAsync<{ metadata_json: string }>(
      "SELECT metadata_json FROM canvas_connections WHERE app_user_id = ? ORDER BY institution_id",
      appUserId,
    );
    return rows.flatMap((row) => {
      try {
        return [JSON.parse(row.metadata_json) as CanvasConnection];
      } catch {
        return [];
      }
    });
  },

  async saveConnection(appUserId: string, connection: CanvasConnection): Promise<void> {
    const db = await database();
    await db.runAsync(
      `INSERT INTO canvas_connections(app_user_id, institution_id, metadata_json)
       VALUES (?, ?, ?)
       ON CONFLICT(app_user_id, institution_id) DO UPDATE SET metadata_json = excluded.metadata_json`,
      appUserId,
      connection.institutionId,
      JSON.stringify(connection),
    );
  },

  async deleteConnection(appUserId: string, institutionId: string): Promise<void> {
    const db = await database();
    await db.runAsync(
      "DELETE FROM canvas_connections WHERE app_user_id = ? AND institution_id = ?",
      appUserId,
      institutionId,
    );
  },

  async getCache<T>(appUserId: string, key: string): Promise<T | null> {
    const db = await database();
    const row = await db.getFirstAsync<{ value_json: string }>(
      "SELECT value_json FROM entity_cache WHERE app_user_id = ? AND cache_key = ?",
      appUserId,
      key,
    );
    if (!row) return null;
    try {
      return JSON.parse(row.value_json) as T;
    } catch {
      return null;
    }
  },

  async setCache(appUserId: string, key: string, value: unknown): Promise<void> {
    const db = await database();
    await db.runAsync(
      `INSERT INTO entity_cache(app_user_id, cache_key, value_json, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(app_user_id, cache_key) DO UPDATE SET
         value_json = excluded.value_json,
         updated_at = excluded.updated_at`,
      appUserId,
      key,
      JSON.stringify(value),
      new Date().toISOString(),
    );
  },

  async clearInstitutionData(appUserId: string, institutionId: string): Promise<void> {
    const db = await database();
    await db.runAsync(
      "DELETE FROM entity_cache WHERE app_user_id = ? AND cache_key LIKE ?",
      appUserId,
      `%:${institutionId}:%`,
    );
    await db.runAsync(
      "DELETE FROM grade_snapshots WHERE app_user_id = ? AND institution_id = ?",
      appUserId,
      institutionId,
    );
  },

  async clearUserData(appUserId: string): Promise<void> {
    const db = await database();
    await db.withTransactionAsync(async () => {
      await db.runAsync("DELETE FROM entity_cache WHERE app_user_id = ?", appUserId);
      await db.runAsync("DELETE FROM grade_snapshots WHERE app_user_id = ?", appUserId);
      await db.runAsync("DELETE FROM canvas_connections WHERE app_user_id = ?", appUserId);
    });
  },

  async migrateUserData(sourceUserId: string, targetUserId: string): Promise<void> {
    if (sourceUserId === targetUserId) return;
    const db = await database();
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT OR REPLACE INTO canvas_connections(app_user_id, institution_id, metadata_json)
         SELECT ?, institution_id, metadata_json
         FROM canvas_connections WHERE app_user_id = ?`,
        targetUserId,
        sourceUserId,
      );
      await db.runAsync(
        `INSERT OR REPLACE INTO entity_cache(app_user_id, cache_key, value_json, updated_at)
         SELECT ?, cache_key, value_json, updated_at
         FROM entity_cache WHERE app_user_id = ?`,
        targetUserId,
        sourceUserId,
      );
      await db.runAsync(
        `INSERT INTO grade_snapshots
         (id, app_user_id, institution_id, canvas_course_id, score, letter_grade, recorded_at, source)
         SELECT lower(hex(randomblob(16))), ?, institution_id, canvas_course_id, score, letter_grade, recorded_at, source
         FROM grade_snapshots WHERE app_user_id = ?`,
        targetUserId,
        sourceUserId,
      );
    });
  },

  async recordGradeSnapshot(input: Omit<GradeSnapshot, "id" | "recordedAt" | "source">): Promise<void> {
    const db = await database();
    const previous = await db.getFirstAsync<{ score: number | null; letter_grade: string | null }>(
      `SELECT score, letter_grade FROM grade_snapshots
       WHERE app_user_id = ? AND institution_id = ? AND canvas_course_id = ?
       ORDER BY recorded_at DESC LIMIT 1`,
      input.appUserId,
      input.institutionId,
      input.canvasCourseId,
    );
    if (previous && previous.score === input.score && previous.letter_grade === input.letterGrade) return;
    await db.runAsync(
      `INSERT INTO grade_snapshots
       (id, app_user_id, institution_id, canvas_course_id, score, letter_grade, recorded_at, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'canvas-sync')`,
      createLocalId(),
      input.appUserId,
      input.institutionId,
      input.canvasCourseId,
      input.score,
      input.letterGrade,
      new Date().toISOString(),
    );
  },

  async gradeSnapshots(
    appUserId: string,
    institutionId: string,
    canvasCourseId: string,
  ): Promise<GradeSnapshot[]> {
    const db = await database();
    const rows = await db.getAllAsync<{
      id: string;
      app_user_id: string;
      institution_id: string;
      canvas_course_id: string;
      score: number | null;
      letter_grade: string | null;
      recorded_at: string;
    }>(
      `SELECT * FROM grade_snapshots
       WHERE app_user_id = ? AND institution_id = ? AND canvas_course_id = ?
       ORDER BY recorded_at ASC`,
      appUserId,
      institutionId,
      canvasCourseId,
    );
    return rows.map((row) => ({
      id: row.id,
      appUserId: row.app_user_id,
      institutionId: row.institution_id,
      canvasCourseId: row.canvas_course_id,
      score: row.score,
      letterGrade: row.letter_grade,
      recordedAt: row.recorded_at,
      source: "canvas-sync",
    }));
  },
};
