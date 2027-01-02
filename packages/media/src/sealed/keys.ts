import { createHmac, timingSafeEqual } from 'node:crypto';

export interface MediaKey {
  readonly version: number;
  readonly key: Uint8Array;
}

export interface MediaKeys {
  readonly newest: MediaKey;
  // A key that was added since the start can be found too, so it may take a look at the disk.
  of(version: number): Promise<Uint8Array | undefined>;
  // Every version that is known now.
  all(): ReadonlyMap<number, Uint8Array>;
}

const KEY_BYTES = 32;

export function mediaKeys(versions: ReadonlyMap<number, Uint8Array>): MediaKeys {
  const newest = Math.max(...versions.keys());
  const key = versions.get(newest);
  if (key === undefined) throw new TypeError('there is no media key');
  for (const [version, bytes] of versions) {
    if (!Number.isInteger(version) || version < 1 || version > 0xffff_ffff) {
      throw new TypeError('the version of a media key must be a whole number from 1');
    }
    if (bytes.byteLength !== KEY_BYTES)
      throw new TypeError(`media key ${version} must have 32 bytes`);
  }
  return {
    newest: { version: newest, key },
    of: async (version) => versions.get(version),
    all: () => versions,
  };
}

export type Fingerprints = ReadonlyMap<number, Uint8Array>;

// Says which key a version is without giving the key away.
export function fingerprintOf(key: Uint8Array): Buffer {
  return createHmac('sha256', key).update('kronaut/media-key-fingerprint/v1').digest();
}

export interface MediaKeyFault {
  readonly version: number;
  readonly problem: 'missing' | 'different';
}

// Every version with a fingerprint has to be there, because a kept backup or a file that comes back may need it.
export async function mediaKeyFaults(
  keys: MediaKeys,
  fingerprints: Fingerprints,
): Promise<MediaKeyFault[]> {
  const faults: MediaKeyFault[] = [];
  for (const version of [...fingerprints.keys()].sort((a, b) => a - b)) {
    const key = await keys.of(version);
    const known = fingerprints.get(version);
    if (key === undefined) faults.push({ version, problem: 'missing' });
    else if (known?.byteLength !== 32 || !timingSafeEqual(fingerprintOf(key), known)) {
      faults.push({ version, problem: 'different' });
    }
  }
  return faults;
}
