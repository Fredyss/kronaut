import { createHash } from 'node:crypto';

export const WORD = /[\p{L}\p{N}]+/gu;

export function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export const MAX_NAME_WORDS = 3;

export function nameHash(name: string): string {
  const words = name.normalize('NFC').toLowerCase().match(WORD) ?? [];
  if (words.length === 0 || words.length > MAX_NAME_WORDS) {
    throw new Error(`a denied name has 1 to ${MAX_NAME_WORDS} words, got ${words.length}`);
  }
  return tokenHash(words.join(''));
}

if (import.meta.main) {
  for (const name of process.argv.slice(2)) console.log(nameHash(name));
}
