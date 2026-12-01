import { createHash } from 'node:crypto';

export const WORD = /[\p{L}\p{N}]+/gu;

export function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function nameHash(name: string): string {
  return tokenHash((name.normalize('NFC').toLowerCase().match(WORD) ?? []).join(''));
}

if (import.meta.main) {
  for (const name of process.argv.slice(2)) console.log(nameHash(name));
}
