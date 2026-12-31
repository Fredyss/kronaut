export const NAME_MAX_LENGTH = 120;

// A pasted name can hold a tab or a line break that nobody sees, and the server refuses those.
export function cleanName(typed: string): string {
  return typed
    .replace(/\p{Cc}+/gu, ' ')
    .normalize('NFC')
    .trim();
}

export function isName(name: string): boolean {
  return name !== '' && [...name].length <= NAME_MAX_LENGTH;
}
