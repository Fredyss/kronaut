import { type MediaKeyFault, mediaKeyFaults } from '@kronaut/media';
import { readMediaKeys } from '../../../infrastructure/media-keys/media-keys.ts';
import { CommandError } from '../errors.ts';
import type { Manifest } from './manifest.ts';

export interface MediaKeyTarget {
  readonly mediaKeysDir: string;
  // Versions that the operator says are lost for good, and the files with them.
  readonly lostMediaKeys: readonly number[];
}

async function faultsOf(
  fingerprints: Manifest['media_keys'],
  dir: string,
): Promise<MediaKeyFault[]> {
  const known = Object.entries(fingerprints);
  if (known.length === 0) return [];
  return await mediaKeyFaults(
    await readMediaKeys(dir),
    new Map(known.map(([version, hex]) => [Number(version), Buffer.from(hex, 'hex')])),
  );
}

// Before anything is restored: a server whose keys don't open the files of this backup must not get it (ADR-0124).
export async function checkMediaKeys(
  { media_keys }: Manifest,
  { mediaKeysDir: dir, lostMediaKeys }: MediaKeyTarget,
): Promise<void> {
  const unnamed = lostMediaKeys.find((version) => media_keys[version] === undefined);
  if (unnamed !== undefined) {
    throw new CommandError((m) => m.media_key_not_in_backup({ version: unnamed }));
  }
  const faults = (await faultsOf(media_keys, dir)).map(({ version }) => version);
  const good = lostMediaKeys.find((version) => !faults.includes(version));
  if (good !== undefined) throw new CommandError((m) => m.media_key_not_lost({ version: good }));
  const open = faults.filter((version) => !lostMediaKeys.includes(version));
  if (open.length === 0) return;
  throw new CommandError((m, locale) =>
    m.media_keys_lacking({
      count: open.length,
      versions: new Intl.ListFormat(locale).format(open.map(String)),
      dir,
    }),
  );
}
