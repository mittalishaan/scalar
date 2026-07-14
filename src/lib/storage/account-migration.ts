import { localRepository } from "@/lib/storage/local-repository";
import { canvasTokenKey, tokenVault } from "@/lib/storage/token-vault";

export const deviceOnlyUserId = "scalar-local-testing-user";

/**
 * Moves Canvas data already connected on this device into a newly authenticated
 * Scalar account. Tokens remain inside SecureStore and are never copied to Firebase.
 */
export const adoptDeviceOnlyCanvasData = async (targetUserId: string): Promise<boolean> => {
  if (!targetUserId || targetUserId === deviceOnlyUserId) return false;
  const sourceConnections = await localRepository.connections(deviceOnlyUserId);
  if (!sourceConnections.length) return false;

  const targetConnections = await localRepository.connections(targetUserId);
  const targetByInstitution = new Map(targetConnections.map((connection) => [connection.institutionId, connection]));

  await localRepository.migrateUserData(deviceOnlyUserId, targetUserId);
  for (const sourceConnection of sourceConnections) {
    const sourceToken = await tokenVault.read(deviceOnlyUserId, sourceConnection.institutionId);
    if (sourceToken) await tokenVault.save(targetUserId, sourceConnection.institutionId, sourceToken);
    const connection = targetByInstitution.get(sourceConnection.institutionId) ?? sourceConnection;
    await localRepository.saveConnection(targetUserId, {
      ...connection,
      tokenStorageKey: canvasTokenKey(targetUserId, sourceConnection.institutionId),
    });
  }

  await tokenVault.clearAll(deviceOnlyUserId);
  await localRepository.clearUserData(deviceOnlyUserId);
  return true;
};
