import { hmacToken } from '../../../base/crypto/crypto.ts';

const CODE = /^[0-9A-HJKMNP-TV-Z]{16}$/;

export function readRecoveryCode(typed: string): string | null {
  const code = typed
    .normalize('NFKC')
    .toUpperCase()
    .replaceAll(/[\s-]/g, '')
    .replaceAll('O', '0')
    .replaceAll(/[IL]/g, '1');
  return CODE.test(code) ? code : null;
}

export function recoveryCodeHash(key: Uint8Array, userId: string, code: string): Buffer {
  return hmacToken(key, `${userId}|${code}`);
}
