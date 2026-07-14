import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { secureStoreKey } from "@/lib/storage/secure-key";
import { normalizeCanvasAccessToken } from "@/utils/token-normalize";

const tokenIndexKey = (appUserId: string): string =>
  secureStoreKey("canvas_token_index", appUserId);

export const canvasTokenKey = (appUserId: string, institutionId: string): string =>
  secureStoreKey("canvas_token", appUserId, institutionId);

const requireNativeSecureStore = (): void => {
  if (Platform.OS === "web") {
    throw new Error("Canvas token connections require Scalar on iOS or Android secure storage.");
  }
};

const readIndex = async (appUserId: string): Promise<string[]> => {
  const raw = await SecureStore.getItemAsync(tokenIndexKey(appUserId));
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
};

export const tokenVault = {
  async save(appUserId: string, institutionId: string, token: string): Promise<string> {
    requireNativeSecureStore();
    const key = canvasTokenKey(appUserId, institutionId);
    await SecureStore.setItemAsync(key, normalizeCanvasAccessToken(token), {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    const index = new Set(await readIndex(appUserId));
    index.add(institutionId);
    await SecureStore.setItemAsync(tokenIndexKey(appUserId), JSON.stringify([...index]), {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    return key;
  },

  async read(appUserId: string, institutionId: string): Promise<string | null> {
    if (Platform.OS === "web") return null;
    requireNativeSecureStore();
    return SecureStore.getItemAsync(canvasTokenKey(appUserId, institutionId));
  },

  async remove(appUserId: string, institutionId: string): Promise<void> {
    if (Platform.OS === "web") return;
    requireNativeSecureStore();
    await SecureStore.deleteItemAsync(canvasTokenKey(appUserId, institutionId));
    const index = (await readIndex(appUserId)).filter((id) => id !== institutionId);
    await SecureStore.setItemAsync(tokenIndexKey(appUserId), JSON.stringify(index));
  },

  async clearAll(appUserId: string): Promise<void> {
    if (Platform.OS === "web") return;
    requireNativeSecureStore();
    const institutionIds = await readIndex(appUserId);
    await Promise.all(
      institutionIds.map((institutionId) =>
        SecureStore.deleteItemAsync(canvasTokenKey(appUserId, institutionId)),
      ),
    );
    await SecureStore.deleteItemAsync(tokenIndexKey(appUserId));
  },
};
