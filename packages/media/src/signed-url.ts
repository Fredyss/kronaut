import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto';
import { isStorageKey, STORAGE_KEY_RE } from './storage-key.ts';

export const MEDIA_URL_MAX_TTL_SECONDS = 86_400;

export type MediaRequestVerification =
  | { ok: true; storageKey: string; downloadName?: string }
  | { ok: false; reason: 'malformed' | 'expired' | 'bad_signature' };

const MIN_SECRET_BYTES = 32;
const SIGNING_KEY_BYTES = 32;
const MAX_EXPIRES_AT = 99_999_999_999;
const PATH_PREFIX = '/m/';
const EXP_RE = /^[1-9][0-9]{0,10}$/;
const SIG_RE = /^[A-Za-z0-9_-]{43}$/;
const DOWNLOAD_NAME_RE = /^[^\p{Cc}]{1,255}$/u;

function assertSigningKey(key: Uint8Array): void {
  if (!(key instanceof Uint8Array) || key.byteLength !== SIGNING_KEY_BYTES) {
    throw new TypeError('media signing key must be 32 bytes');
  }
}

// A link and a download start with different words, so the signature of one never fits the other.
function computeSignature(
  key: Uint8Array,
  storageKey: string,
  expiresAt: number,
  downloadName?: string,
): string {
  const message =
    downloadName === undefined
      ? `v1\n${storageKey}\n${expiresAt}`
      : `v1-download\n${storageKey}\n${expiresAt}\n${downloadName}`;
  return createHmac('sha256', key).update(message, 'utf8').digest('base64url');
}

export function deriveMediaSigningKey(masterSecret: Uint8Array): Buffer {
  if (!(masterSecret instanceof Uint8Array) || masterSecret.byteLength < MIN_SECRET_BYTES) {
    throw new TypeError('master secret must be at least 32 bytes');
  }
  return Buffer.from(
    hkdfSync('sha256', masterSecret, new Uint8Array(0), 'kronaut/media-url/v1', SIGNING_KEY_BYTES),
  );
}

function assertSignable(key: Uint8Array, storageKey: string, expiresAt: number): void {
  assertSigningKey(key);
  if (!isStorageKey(storageKey)) {
    throw new TypeError('invalid storage key');
  }
  if (!Number.isSafeInteger(expiresAt) || expiresAt < 1 || expiresAt > MAX_EXPIRES_AT) {
    throw new TypeError('expiresAt must be an integer unix timestamp in seconds');
  }
}

export function signMediaPath(key: Uint8Array, storageKey: string, expiresAt: number): string {
  assertSignable(key, storageKey, expiresAt);
  const sig = computeSignature(key, storageKey, expiresAt);
  return `${PATH_PREFIX}${storageKey}?exp=${expiresAt}&sig=${sig}`;
}

export function signDownloadPath(
  key: Uint8Array,
  storageKey: string,
  expiresAt: number,
  downloadName: string,
): string {
  assertSignable(key, storageKey, expiresAt);
  if (!DOWNLOAD_NAME_RE.test(downloadName)) {
    throw new TypeError('a download name has 1 to 255 characters and no control characters');
  }
  const sig = computeSignature(key, storageKey, expiresAt, downloadName);
  const name = encodeURIComponent(downloadName);
  return `${PATH_PREFIX}${storageKey}?exp=${expiresAt}&name=${name}&sig=${sig}`;
}

interface SignedQuery {
  readonly exp: string;
  readonly sig: string;
  readonly name?: string;
}

const QUERY_FIELDS: ReadonlySet<string> = new Set(['exp', 'sig', 'name']);

function decodeName(value: string): string | null {
  try {
    const name = decodeURIComponent(value);
    return DOWNLOAD_NAME_RE.test(name) ? name : null;
  } catch {
    return null;
  }
}

function parseQuery(search: string): SignedQuery | null {
  if (!search.startsWith('?')) return null;
  const fields = new Map<string, string>();
  for (const part of search.slice(1).split('&')) {
    const eq = part.indexOf('=');
    const field = part.slice(0, Math.max(eq, 0));
    if (!QUERY_FIELDS.has(field) || fields.has(field)) return null;
    fields.set(field, part.slice(eq + 1));
  }
  const exp = fields.get('exp');
  const sig = fields.get('sig');
  if (exp === undefined || sig === undefined) return null;
  const encoded = fields.get('name');
  if (encoded === undefined) return { exp, sig };
  const name = decodeName(encoded);
  return name === null ? null : { exp, sig, name };
}

export function verifyMediaRequest(
  key: Uint8Array,
  pathname: string,
  search: string,
  nowSeconds: number,
): MediaRequestVerification {
  assertSigningKey(key);
  if (!Number.isFinite(nowSeconds)) {
    throw new TypeError('nowSeconds must be a finite number');
  }
  if (!pathname.startsWith(PATH_PREFIX)) {
    return { ok: false, reason: 'malformed' };
  }
  const storageKey = pathname.slice(PATH_PREFIX.length);
  if (!STORAGE_KEY_RE.test(storageKey)) {
    return { ok: false, reason: 'malformed' };
  }
  const query = parseQuery(search);
  if (query === null || !EXP_RE.test(query.exp) || !SIG_RE.test(query.sig)) {
    return { ok: false, reason: 'malformed' };
  }
  const exp = Number(query.exp);
  if (exp - nowSeconds > MEDIA_URL_MAX_TTL_SECONDS) {
    return { ok: false, reason: 'malformed' };
  }
  const expected = Buffer.from(computeSignature(key, storageKey, exp, query.name), 'utf8');
  const actual = Buffer.from(query.sig, 'utf8');
  if (expected.byteLength !== actual.byteLength || !timingSafeEqual(expected, actual)) {
    return { ok: false, reason: 'bad_signature' };
  }
  if (nowSeconds > exp) {
    return { ok: false, reason: 'expired' };
  }
  return {
    ok: true,
    storageKey,
    ...(query.name === undefined ? {} : { downloadName: query.name }),
  };
}
