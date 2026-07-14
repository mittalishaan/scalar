const safeSegment = (value: string): string =>
  value.replace(/[^A-Za-z0-9._-]/g, "_");

export const secureStoreKey = (namespace: string, ...segments: string[]): string =>
  [namespace, ...segments].map(safeSegment).join(".");
