import type { SyncStatus } from "@/types/domain";

export interface ItemSyncResult<T> {
  items: T[];
  status: SyncStatus;
  failedInstitutions: string[];
}

/** A failed live refresh must not replace a populated local/cloud snapshot. */
export const preferUsableSyncResult = <T>(
  refreshed: ItemSyncResult<T> | undefined,
  cached: ItemSyncResult<T> | undefined,
): ItemSyncResult<T> | undefined => {
  if (refreshed?.items.length && refreshed.status !== "offline") return refreshed;
  if (cached?.items.length) return cached;
  return refreshed ?? cached;
};
