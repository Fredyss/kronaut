const EXTENSIONS: ReadonlyMap<string | null, string> = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['video/mp4', '.mp4'],
]);

export function fileExtension(mime: string | null): string {
  return EXTENSIONS.get(mime) ?? '';
}
