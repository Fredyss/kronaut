import { isTesting } from './structure.ts';

const APP_ALONE =
  /\baccount\??\.seed\b|\{[^{}]*\bseed\b[^{}]*\}\s*=\s*account\b|\btotp_(?:kek_version|secret_ciphertext|enabled)\b/;
const AUTH = 'apps/server/src/identity/auth/second-factor';
const MAY_READ = new Set([`${AUTH}/account.ts`, `${AUTH}/codes.ts`, `${AUTH}/factor-store.ts`]);

// A place that asks whether there is an authenticator app would let the password alone in where there is only a passkey.
export function appAloneReaders(sources: ReadonlyMap<string, string>): string[] {
  return [...sources]
    .filter(([file, source]) => APP_ALONE.test(source) && !MAY_READ.has(file) && !isTesting(file))
    .map(([file]) => file);
}
