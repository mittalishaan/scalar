import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";

import { firebaseAuth, firebaseFirestore } from "@/lib/firebase/client";
import type { CanvasConnection, NormalizedAssignment, NormalizedCourse } from "@/types/domain";
import { cloudSafeAssignments } from "@/utils/cloud-snapshot";
import { uniqueById } from "@/utils/collections";

const schemaVersion = 1;

export interface CloudInstitutionSnapshot {
  connection: Omit<CanvasConnection, "tokenStorageKey">;
  courses: NormalizedCourse[];
}

const canSync = (appUserId: string): boolean =>
  Boolean(firebaseFirestore && firebaseAuth?.currentUser?.uid === appUserId);

const safeDocumentId = (value: string): string => encodeURIComponent(value);

const withoutUndefined = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const cloudConnection = (connection: CanvasConnection): Omit<CanvasConnection, "tokenStorageKey"> => {
  const { tokenStorageKey: _tokenStorageKey, ...metadata } = connection;
  return withoutUndefined(metadata);
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const parseInstitutionSnapshot = (value: unknown): CloudInstitutionSnapshot | null => {
  if (!isRecord(value) || value.schemaVersion !== schemaVersion || !isRecord(value.connection) || !Array.isArray(value.courses)) {
    return null;
  }
  const connection = value.connection;
  if (
    typeof connection.institutionId !== "string" ||
    typeof connection.institutionName !== "string" ||
    typeof connection.canvasBaseUrl !== "string"
  ) return null;
  const courses = value.courses.flatMap((course) => {
    if (
      !isRecord(course) ||
      typeof course.id !== "string" ||
      typeof course.canvasId !== "string" ||
      course.institutionId !== connection.institutionId
    ) return [];
    return [{
      ...course,
      latestGradeUpdatedAt: typeof course.latestGradeUpdatedAt === "string"
        ? course.latestGradeUpdatedAt
        : null,
    } as unknown as NormalizedCourse];
  });
  return {
    connection: connection as unknown as Omit<CanvasConnection, "tokenStorageKey">,
    courses,
  };
};

export const uploadCloudInstitution = async (
  appUserId: string,
  connection: CanvasConnection,
  courses: NormalizedCourse[],
): Promise<void> => {
  const firestore = firebaseFirestore;
  if (!canSync(appUserId) || !firestore) return;
  await setDoc(
    doc(firestore, "scalarUsers", appUserId, "institutions", safeDocumentId(connection.institutionId)),
    {
      schemaVersion,
      connection: cloudConnection(connection),
      courses: withoutUndefined(courses),
      updatedAt: serverTimestamp(),
    },
  );
};

export const downloadCloudInstitutions = async (appUserId: string): Promise<CloudInstitutionSnapshot[]> => {
  const firestore = firebaseFirestore;
  if (!canSync(appUserId) || !firestore) return [];
  const snapshots = await getDocs(collection(firestore, "scalarUsers", appUserId, "institutions"));
  return snapshots.docs.flatMap((snapshot) => {
    const parsed = parseInstitutionSnapshot(snapshot.data());
    return parsed ? [parsed] : [];
  });
};

export const watchCloudInstitutions = (
  appUserId: string,
  onChange: () => void,
): (() => void) => {
  const firestore = firebaseFirestore;
  if (!canSync(appUserId) || !firestore) return () => undefined;
  let receivedInitialSnapshot = false;
  return onSnapshot(
    collection(firestore, "scalarUsers", appUserId, "institutions"),
    () => {
      if (!receivedInitialSnapshot) {
        receivedInitialSnapshot = true;
        return;
      }
      onChange();
    },
    () => undefined,
  );
};

export const uploadCloudCourseAssignments = async (
  appUserId: string,
  institutionId: string,
  canvasCourseId: string,
  assignments: NormalizedAssignment[],
): Promise<void> => {
  const firestore = firebaseFirestore;
  if (!canSync(appUserId) || !firestore) return;
  await setDoc(
    doc(firestore, "scalarUsers", appUserId, "courseAssignments", safeDocumentId(`${institutionId}:${canvasCourseId}`)),
    {
      schemaVersion,
      institutionId,
      canvasCourseId,
      assignments: cloudSafeAssignments(assignments),
      updatedAt: serverTimestamp(),
    },
  );
};

export const downloadCloudCourseAssignments = async (
  appUserId: string,
  institutionId: string,
  canvasCourseId: string,
): Promise<NormalizedAssignment[]> => {
  const firestore = firebaseFirestore;
  if (!canSync(appUserId) || !firestore) return [];
  const snapshot = await getDoc(
    doc(firestore, "scalarUsers", appUserId, "courseAssignments", safeDocumentId(`${institutionId}:${canvasCourseId}`)),
  );
  const value: unknown = snapshot.data();
  if (!isRecord(value) || value.schemaVersion !== schemaVersion || !Array.isArray(value.assignments)) return [];
  return uniqueById(value.assignments.filter((assignment) =>
    isRecord(assignment) &&
    assignment.institutionId === institutionId &&
    assignment.canvasCourseId === canvasCourseId,
  ) as unknown as NormalizedAssignment[]);
};

export const uploadCloudUpcoming = async (
  appUserId: string,
  institutionId: string,
  assignments: NormalizedAssignment[],
): Promise<void> => {
  const firestore = firebaseFirestore;
  if (!canSync(appUserId) || !firestore) return;
  await setDoc(
    doc(firestore, "scalarUsers", appUserId, "upcoming", safeDocumentId(institutionId)),
    {
      schemaVersion,
      institutionId,
      assignments: cloudSafeAssignments(assignments),
      updatedAt: serverTimestamp(),
    },
  );
};

export const downloadCloudUpcoming = async (
  appUserId: string,
  institutionIds: string[],
): Promise<NormalizedAssignment[]> => {
  const firestore = firebaseFirestore;
  if (!canSync(appUserId) || !firestore) return [];
  const snapshots = await Promise.all(institutionIds.map((institutionId) =>
    getDoc(doc(firestore, "scalarUsers", appUserId, "upcoming", safeDocumentId(institutionId))),
  ));
  return uniqueById(snapshots.flatMap((snapshot) => {
    const value: unknown = snapshot.data();
    return isRecord(value) && value.schemaVersion === schemaVersion && Array.isArray(value.assignments)
      ? value.assignments as NormalizedAssignment[]
      : [];
  }));
};

export const deleteCloudInstitution = async (appUserId: string, institutionId: string): Promise<void> => {
  const firestore = firebaseFirestore;
  if (!canSync(appUserId) || !firestore) return;
  await Promise.all([
    deleteDoc(doc(firestore, "scalarUsers", appUserId, "institutions", safeDocumentId(institutionId))),
    deleteDoc(doc(firestore, "scalarUsers", appUserId, "upcoming", safeDocumentId(institutionId))),
  ]);
  const courseSnapshots = await getDocs(query(
    collection(firestore, "scalarUsers", appUserId, "courseAssignments"),
    where("institutionId", "==", institutionId),
  ));
  if (courseSnapshots.empty) return;
  const batch = writeBatch(firestore);
  courseSnapshots.docs.forEach((snapshot) => batch.delete(snapshot.ref));
  await batch.commit();
};

export const deleteCloudAccount = async (appUserId: string): Promise<void> => {
  const firestore = firebaseFirestore;
  if (!canSync(appUserId) || !firestore) return;
  const collections = ["institutions", "courseAssignments", "upcoming"] as const;
  const snapshots = await Promise.all(collections.map((name) =>
    getDocs(collection(firestore, "scalarUsers", appUserId, name)),
  ));
  const references = snapshots.flatMap((snapshot) => snapshot.docs.map((item) => item.ref));
  for (let offset = 0; offset < references.length; offset += 400) {
    const batch = writeBatch(firestore);
    references.slice(offset, offset + 400).forEach((reference) => batch.delete(reference));
    await batch.commit();
  }
};
