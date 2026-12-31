interface FirstUse<T> {
  readonly image: T;
  readonly content: number;
  readonly index: number;
}

export function distinctImages<T extends { readonly id: string }>(
  lists: readonly (readonly T[])[],
): FirstUse<T>[] {
  const seen = new Map<string, FirstUse<T>>();
  for (const [content, images] of lists.entries()) {
    for (const [index, image] of images.entries()) {
      if (!seen.has(image.id)) seen.set(image.id, { image, content, index });
    }
  }
  return [...seen.values()];
}
