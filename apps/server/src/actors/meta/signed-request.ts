import { createHash, createHmac, randomBytes } from 'node:crypto';

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const CODE_LENGTH = 20;

export function requestHash(signedRequest: string): Buffer {
  return createHash('sha256').update(signedRequest, 'utf8').digest();
}

export function subjectHmac(key: Uint8Array, userId: string): Buffer {
  return createHmac('sha256', key).update(userId, 'utf8').digest();
}

export function newConfirmationCode(): string {
  return [...randomBytes(CODE_LENGTH)].map((byte) => BASE32[byte >>> 3]).join('');
}
