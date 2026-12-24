import { createHash, createHmac, randomBytes } from 'node:crypto';

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const CODE_LENGTH = 20;

// One signature can be written in several ways in base64, so its bytes are written anew before the text is hashed.
export function requestHash(signedRequest: string): Buffer {
  const dot = signedRequest.indexOf('.');
  const signature = Buffer.from(signedRequest.slice(0, dot), 'base64url').toString('base64url');
  const text = `${signature}${signedRequest.slice(dot)}`;
  return createHash('sha256').update(text, 'utf8').digest();
}

export function subjectHmac(key: Uint8Array, userId: string): Buffer {
  return createHmac('sha256', key).update(userId, 'utf8').digest();
}

export function newConfirmationCode(): string {
  return [...randomBytes(CODE_LENGTH)].map((byte) => BASE32[byte >>> 3]).join('');
}
