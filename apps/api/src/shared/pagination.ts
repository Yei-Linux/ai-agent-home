export interface SinglePage<T> {
  items: T[];
  nextCursor: null;
}

export function toSinglePage<T>(items: T[]): SinglePage<T> {
  return { items, nextCursor: null };
}
