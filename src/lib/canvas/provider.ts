import { MockCanvasProvider } from "@/lib/canvas/mock-provider";
import { OAuthCanvasProvider } from "@/lib/canvas/oauth-provider";
import { PersonalTokenCanvasProvider } from "@/lib/canvas/personal-token-provider";
import type { CanvasDataMode, CanvasProvider } from "@/types/domain";

export const canvasDataMode = (): CanvasDataMode =>
  process.env.EXPO_PUBLIC_CANVAS_DATA_MODE ?? "personal-access-token";

export const createCanvasProvider = (appUserId: string): CanvasProvider => {
  switch (canvasDataMode()) {
    case "personal-access-token":
      return new PersonalTokenCanvasProvider(appUserId);
    case "oauth":
      return new OAuthCanvasProvider();
    case "mock":
      return new MockCanvasProvider();
  }
};
