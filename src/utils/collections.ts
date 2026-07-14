export const uniqueById = <T extends { id: string }>(items: T[]): T[] =>
  [...new Map(items.map((item) => [item.id, item])).values()];
