export function pausedFirst<T>(items: readonly T[], paused: (item: T) => boolean): readonly T[] {
  return [...items.filter(paused), ...items.filter((item) => !paused(item))];
}
