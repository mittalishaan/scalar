import type { CanvasObjectType, GlobalCanvasId } from "@/types/domain";

export const globalCanvasId = (
  institutionId: string,
  objectType: CanvasObjectType,
  canvasId: string | number,
): GlobalCanvasId => `${institutionId}:${objectType}:${String(canvasId)}`;

export const canvasIdFromGlobal = (id: string): string => id.split(":").at(-1) ?? id;

export const createLocalId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
