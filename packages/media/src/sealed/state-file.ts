import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFile, rename, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { toChunks } from '../object-file.ts';
import { placesIn } from '../places.ts';
import { isErrno } from '../stat-or-null.ts';
import { writeBeside } from '../write-beside.ts';
import { type Fingerprints, type MediaKeys, mediaKeyFaults } from './keys.ts';

const NAME = '.keys.json';
const MAC_PURPOSE = 'kronaut/media-state/v1';

// What the database says about the media keys, for the media server, which has no database (ADR-0124).
export interface MediaState {
  readonly fingerprints: Fingerprints;
  readonly allowsPlain: boolean;
}

export class MediaStateError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'MediaStateError';
  }
}

interface Body {
  readonly allowsPlain: boolean;
  readonly fingerprints: Readonly<Record<string, string>>;
}

function macOf(key: Uint8Array, version: number, { allowsPlain, fingerprints }: Body): Buffer {
  const lines = Object.entries(fingerprints)
    .map(([each, hex]) => [Number(each), hex] as const)
    .sort(([a], [b]) => a - b)
    .map(([each, hex]) => `${each} ${hex}`);
  return createHmac('sha256', key)
    .update([MAC_PURPOSE, String(version), String(allowsPlain), ...lines].join('\n'))
    .digest();
}

function bodyOf({ fingerprints, allowsPlain }: MediaState): Body {
  const hex = [...fingerprints].map(
    ([version, bytes]) => [String(version), Buffer.from(bytes).toString('hex')] as const,
  );
  return { allowsPlain, fingerprints: Object.fromEntries<string>(hex) };
}

export async function writeMediaState(
  mediaDir: string,
  keys: MediaKeys,
  state: MediaState,
): Promise<void> {
  const body = bodyOf(state);
  const { version, key } = keys.newest;
  const text = `${JSON.stringify({ ...body, signedBy: version, mac: macOf(key, version, body).toString('hex') })}\n`;
  const path = join(mediaDir, NAME);
  if ((await textAt(path)) === text) return;
  const { tmpDir, makeTmp } = placesIn(mediaDir);
  await makeTmp();
  await writeBeside(tmpDir, toChunks(Buffer.from(text)), (tmpPath) => rename(tmpPath, path));
}

async function textAt(path: string): Promise<string | null> {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (isErrno(error, 'ENOENT')) return null;
    throw error;
  }
}

const HEX = /^[0-9a-f]{64}$/;

function parse(text: string): Body & { readonly signedBy: number; readonly mac: string } {
  const wrong = () => new MediaStateError('it is not one that Kronaut wrote');
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw wrong();
  }
  if (value === null || typeof value !== 'object') throw wrong();
  const { allowsPlain, fingerprints, signedBy, mac } = value as Record<string, unknown>;
  if (typeof allowsPlain !== 'boolean' || typeof signedBy !== 'number') throw wrong();
  if (typeof mac !== 'string' || !HEX.test(mac)) throw wrong();
  if (fingerprints === null || typeof fingerprints !== 'object') throw wrong();
  const known = Object.entries(fingerprints);
  if (!known.every(([version, hex]) => /^[1-9][0-9]*$/.test(version) && HEX.test(String(hex)))) {
    throw wrong();
  }
  return { allowsPlain, signedBy, mac, fingerprints: Object.fromEntries(known) };
}

async function readState(text: string, keys: MediaKeys): Promise<MediaState> {
  const { mac, signedBy, ...body } = parse(text);
  const key = await keys.of(signedBy);
  if (key === undefined) throw new MediaStateError(`the media key ${signedBy} is missing`);
  if (!timingSafeEqual(macOf(key, signedBy, body), Buffer.from(mac, 'hex'))) {
    throw new MediaStateError(`the media key ${signedBy} is not the one that signed it`);
  }
  const fingerprints = new Map(
    Object.entries(body.fingerprints).map(([version, hex]) => [
      Number(version),
      Buffer.from(hex, 'hex'),
    ]),
  );
  const faults = await mediaKeyFaults(keys, fingerprints);
  if (faults.length > 0) {
    const named = faults.map(({ version, problem }) => `${version} is ${problem}`).join(', ');
    throw new MediaStateError(`of the media keys, ${named}`);
  }
  return { fingerprints, allowsPlain: body.allowsPlain };
}

// Looks at the file each time and reads it again only when it changed.
export function mediaStateIn(mediaDir: string, keys: MediaKeys): () => Promise<MediaState> {
  const path = join(mediaDir, NAME);
  let last: { readonly mark: string; readonly state: MediaState } | undefined;
  return async () => {
    const stats = await stat(path, { bigint: true }).catch((cause: unknown) => {
      const missing = isErrno(cause, 'ENOENT');
      throw new MediaStateError(missing ? 'it is missing' : "it can't be read", { cause });
    });
    const mark = `${stats.ino}:${stats.size}:${stats.mtimeNs}:${stats.ctimeNs}`;
    if (last?.mark === mark) return last.state;
    const text = await textAt(path);
    if (text === null) throw new MediaStateError('it is missing');
    const state = await readState(text, keys);
    last = { mark, state };
    return state;
  };
}
