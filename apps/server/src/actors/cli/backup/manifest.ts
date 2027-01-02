import * as z from 'zod';
import { ArchiveError } from './archive.ts';

// A full archive holds the media files itself; one from a backup run lists the copies that lie beside it.
export const FULL_FORMAT = 1;
export const LISTED_FORMAT = 2;
export const MANIFEST_MAX_BYTES = 64 * 1024;

const count = z.number().int().nonnegative();
// The fingerprint of each version of the media key (ADR-0124), as instance_state keeps them.
export const mediaKeysSchema = z.record(
  z.string().regex(/^[1-9][0-9]{0,8}$/),
  z.string().regex(/^[0-9a-f]{64}$/),
);

const manifestSchema = z.strictObject({
  format: z.literal([FULL_FORMAT, LISTED_FORMAT]),
  created_at: z.iso.datetime(),
  schema_version: z.number().int().positive(),
  kek_versions: z.array(z.number().int().min(1).max(32767)),
  // A backup from before the files were encrypted has none.
  media_keys: mediaKeysSchema.default({}),
  media: z.strictObject({ files: count, bytes: count, skipped: count }),
});

export type Manifest = z.infer<typeof manifestSchema>;
export type MediaCounts = Manifest['media'];

export function parseManifest(bytes: Uint8Array): Manifest {
  let raw: unknown;
  try {
    raw = JSON.parse(Buffer.from(bytes).toString('utf8'));
  } catch {
    throw new ArchiveError((m) => m.manifest_invalid_json({}));
  }
  const parsed = manifestSchema.safeParse(raw);
  if (!parsed.success)
    throw new ArchiveError((m) =>
      m.manifest_wrong_format({ format: `${FULL_FORMAT}/${LISTED_FORMAT}` }),
    );
  return parsed.data;
}
